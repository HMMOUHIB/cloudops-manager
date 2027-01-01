#!/bin/bash
# CloudOps Manager, etapes 5 a 7 : NAT, load balancer, serveurs en Auto Scaling.
# A lancer dans CloudShell (us-east-1) quand l'etape 4 est terminee et que la base est Available :  bash 2-serveurs.sh
# Peut etre relance sans danger : ce qui existe deja est garde.
set -euo pipefail
export AWS_REGION=us-east-1 AWS_DEFAULT_REGION=us-east-1 AWS_PAGER=""
stop() { echo; echo "ARRET : $*"; exit 1; }
trap 'echo; echo "ARRET a la ligne $LINENO. Copie les lignes ci-dessus."' ERR
besoin() { if [ -z "$2" ] || [ "$2" = None ]; then stop "$1 introuvable"; fi; }

ACC=$(aws sts get-caller-identity --query Account --output text)
REG="$ACC.dkr.ecr.$AWS_REGION.amazonaws.com"
BUCKET="cloudops-code-$ACC"
subnet() { aws ec2 describe-subnets --filters "Name=tag:Name,Values=$1" --query 'Subnets[0].SubnetId' --output text; }
groupe() { aws ec2 describe-security-groups --filters "Name=vpc-id,Values=$VPC" "Name=group-name,Values=$1" --query 'SecurityGroups[0].GroupId' --output text; }
table()  { aws ec2 describe-route-tables --filters "Name=tag:Name,Values=$1" --query 'RouteTables[0].RouteTableId' --output text; }

echo "1/8 Verifications"
VPC=$(aws ec2 describe-vpcs --filters Name=tag:Name,Values=cloudops-vpc --query 'Vpcs[0].VpcId' --output text); besoin cloudops-vpc "$VPC"
PUB1=$(subnet cloudops-subnet-public1-us-east-1a); besoin public1 "$PUB1"
PUB2=$(subnet cloudops-subnet-public2-us-east-1b); besoin public2 "$PUB2"
APP1=$(subnet cloudops-subnet-private1-us-east-1a); besoin private1 "$APP1"
APP2=$(subnet cloudops-subnet-private2-us-east-1b); besoin private2 "$APP2"
SGALB=$(groupe cloudops-alb-sg); besoin cloudops-alb-sg "$SGALB"
SGAPP=$(groupe cloudops-app-sg); besoin cloudops-app-sg "$SGAPP"
for r in cloudops-api cloudops-web; do
  aws ecr describe-images --repository-name "$r" --image-ids imageTag=latest >/dev/null 2>&1 || stop "image $r absente : lance d'abord 1-images.sh"
done
echo "    reseau, security groups et images : ok"

echo "2/8 Base de donnees"
DBST=$(aws rds describe-db-instances --db-instance-identifier cloudops-db --query 'DBInstances[0].DBInstanceStatus' --output text)
echo "    etat : $DBST"
if [ "$DBST" = stopped ]; then aws rds start-db-instance --db-instance-identifier cloudops-db >/dev/null; fi
if [ "$DBST" != available ]; then echo "    attente (5 a 15 minutes)"; aws rds wait db-instance-available --db-instance-identifier cloudops-db; fi
DBHOST=$(aws rds describe-db-instances --db-instance-identifier cloudops-db --query 'DBInstances[0].Endpoint.Address' --output text); besoin endpoint "$DBHOST"
echo "    $DBHOST"

echo "3/8 Secrets (Parameter Store, chiffres)"
lire() { aws ssm get-parameter --name "$1" --with-decryption --query Parameter.Value --output text 2>/dev/null || true; }
ecrire() { aws ssm put-parameter --name "$1" --type SecureString --overwrite --value "file://$2" >/dev/null; }
umask 077; TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
ANCIEN=$(lire /cloudops/db-password)
if [ -n "$ANCIEN" ]; then MSG="    Mot de passe de la base (Entree = garder celui deja enregistre) : "; else MSG="    Mot de passe de la base (il reste invisible, c'est normal) : "; fi
read -rsp "$MSG" DBPW; echo
DBPW=${DBPW:-$ANCIEN}; [ -n "$DBPW" ] || stop "mot de passe vide"
printf '%s' "$DBPW" > "$TMP/db"; ecrire /cloudops/db-password "$TMP/db"
alea() { python3 -c "import secrets,string;print(''.join(secrets.choice(string.ascii_letters+string.digits) for _ in range($1)))"; }
for s in "jwt 48" "admin-password 16" "demo-password 16"; do
  read -r nom taille <<< "$s"
  if [ -z "$(lire "/cloudops/$nom")" ]; then printf '%s' "$(alea "$taille")" > "$TMP/s"; ecrire "/cloudops/$nom" "$TMP/s"; fi
done
# certificat racine de RDS, pour chiffrer et verifier la connexion a la base
curl -fsS -o "$TMP/tous.pem" https://truststore.pki.rds.amazonaws.com/us-east-1/us-east-1-bundle.pem
python3 - "$TMP" <<'PY'
import re, subprocess, sys
d = sys.argv[1]
for c in re.findall(r'-----BEGIN CERTIFICATE-----.*?-----END CERTIFICATE-----', open(d + '/tous.pem').read(), re.S):
    sujet = subprocess.run(['openssl', 'x509', '-noout', '-subject'], input=c, text=True, capture_output=True).stdout
    if 'RSA2048 G1' in sujet:
        open(d + '/rds-ca.pem', 'w').write(c + '\n'); break
else:
    sys.exit('certificat RDS introuvable')
PY
aws s3 cp "$TMP/rds-ca.pem" "s3://$BUCKET/rds-ca.pem" --no-progress >/dev/null
echo "    ok"

echo "4/8 NAT gateway (les serveurs prives peuvent sortir, personne ne peut entrer)"
NAT=$(aws ec2 describe-nat-gateways --filter "Name=vpc-id,Values=$VPC" Name=state,Values=pending,available --query 'NatGateways[0].NatGatewayId' --output text)
if [ "$NAT" = None ] || [ -z "$NAT" ]; then
  EIP=$(aws ec2 describe-addresses --filters Name=tag:Name,Values=cloudops-nat-ip --query 'Addresses[0].AllocationId' --output text)
  if [ "$EIP" = None ] || [ -z "$EIP" ]; then
    EIP=$(aws ec2 allocate-address --domain vpc --tag-specifications 'ResourceType=elastic-ip,Tags=[{Key=Name,Value=cloudops-nat-ip}]' --query AllocationId --output text)
  fi
  NAT=$(aws ec2 create-nat-gateway --subnet-id "$PUB1" --allocation-id "$EIP" \
    --tag-specifications 'ResourceType=natgateway,Tags=[{Key=Name,Value=cloudops-nat}]' --query NatGateway.NatGatewayId --output text)
fi
echo "    $NAT : attente (1 a 3 minutes)"
aws ec2 wait nat-gateway-available --nat-gateway-ids "$NAT"
for t in cloudops-rtb-private1-us-east-1a cloudops-rtb-private2-us-east-1b; do
  RT=$(table "$t"); besoin "$t" "$RT"
  aws ec2 create-route --route-table-id "$RT" --destination-cidr-block 0.0.0.0/0 --nat-gateway-id "$NAT" >/dev/null 2>&1 \
    || aws ec2 replace-route --route-table-id "$RT" --destination-cidr-block 0.0.0.0/0 --nat-gateway-id "$NAT" >/dev/null
done
echo "    route ajoutee pour les serveurs seulement, pas pour la base"

echo "5/8 Load balancer"
ALB=$(aws elbv2 describe-load-balancers --names cloudops-alb --query 'LoadBalancers[0].LoadBalancerArn' --output text 2>/dev/null || true)
if [ -z "$ALB" ] || [ "$ALB" = None ]; then
  ALB=$(aws elbv2 create-load-balancer --name cloudops-alb --type application --scheme internet-facing \
    --subnets "$PUB1" "$PUB2" --security-groups "$SGALB" --query 'LoadBalancers[0].LoadBalancerArn' --output text)
fi
DNS=$(aws elbv2 describe-load-balancers --load-balancer-arns "$ALB" --query 'LoadBalancers[0].DNSName' --output text)
TG=$(aws elbv2 describe-target-groups --names cloudops-tg --query 'TargetGroups[0].TargetGroupArn' --output text 2>/dev/null || true)
if [ -z "$TG" ] || [ "$TG" = None ]; then
  TG=$(aws elbv2 create-target-group --name cloudops-tg --protocol HTTP --port 3000 --vpc-id "$VPC" --target-type instance \
    --health-check-path /api/wake --health-check-interval-seconds 15 --health-check-timeout-seconds 10 \
    --healthy-threshold-count 2 --unhealthy-threshold-count 3 --matcher HttpCode=200 \
    --query 'TargetGroups[0].TargetGroupArn' --output text)
  aws elbv2 modify-target-group-attributes --target-group-arn "$TG" --attributes Key=deregistration_delay.timeout_seconds,Value=30 >/dev/null
fi
LST=$(aws elbv2 describe-listeners --load-balancer-arn "$ALB" --query 'Listeners[0].ListenerArn' --output text)
if [ -z "$LST" ] || [ "$LST" = None ]; then
  aws elbv2 create-listener --load-balancer-arn "$ALB" --protocol HTTP --port 80 --default-actions "Type=forward,TargetGroupArn=$TG" >/dev/null
fi
echo "    http://$DNS"

echo "6/8 Recette du serveur (launch template)"
python3 - "$TMP" "$DBHOST" "$DNS" > "$TMP/env" <<'PY'
import subprocess, sys
from urllib.parse import quote
def p(n):
    return subprocess.run(['aws','ssm','get-parameter','--name','/cloudops/'+n,'--with-decryption','--query','Parameter.Value','--output','text'],
                          capture_output=True, text=True, check=True).stdout.rstrip('\n')
db = open(sys.argv[1] + '/db').read()
print(f"""DATABASE_URL=postgresql://cloudops:{quote(db, safe='')}@{sys.argv[2]}:5432/cloudops
JWT_SECRET={p('jwt')}
JWT_EXPIRES_IN=1h
API_PORT=4000
CORS_ORIGINS=http://{sys.argv[3]}
ALLOW_REGISTRATION=false
MONITORING_INTERVAL_SECONDS=30
METRICS_RETENTION_DAYS=14
TRUST_PROXY=1
RUN_SEED=true
ADMIN_EMAIL=admin@cloudops.local
ADMIN_PASSWORD={p('admin-password')}
SEED_DEMO_DATA=true
DEMO_PASSWORD={p('demo-password')}""")
PY
ecrire /cloudops/env "$TMP/env"
cat > "$TMP/ud.sh" <<'UD'
#!/bin/bash
# demarrage d'un serveur CloudOps : docker, secrets, images, conteneurs
exec > /var/log/cloudops.log 2>&1
export HOME=/root AWS_DEFAULT_REGION=us-east-1
B=__BUCKET__; R=__REG__
umask 077
essaie() { for _ in 1 2 3 4 5; do "$@" && return 0; sleep 10; done; echo "ECHEC : $1 $2 $3"; return 1; }
journal() { { cat /var/log/cloudops.log; echo "--- api"; docker logs --tail 60 api 2>&1; echo "--- web"; docker logs --tail 20 web 2>&1; } > /tmp/j; aws s3 cp /tmp/j "s3://$B/logs/dernier-serveur.txt" --no-progress; }
essaie dnf install -y docker
systemctl enable --now docker
essaie aws s3 cp "s3://$B/rds-ca.pem" /root/ca.pem --no-progress
essaie aws ssm get-parameter --name /cloudops/env --with-decryption --query Parameter.Value --output text > /root/api.env
connexion() { aws ecr get-login-password | docker login --username AWS --password-stdin "$R"; }
essaie connexion
essaie docker pull -q "$R/cloudops-api:latest"
essaie docker pull -q "$R/cloudops-web:latest"
docker network create cloudops
docker run -d --name api --network cloudops --restart unless-stopped --env-file /root/api.env -e DB_SSL_CA="$(cat /root/ca.pem)" "$R/cloudops-api:latest"
docker run -d --name web --network cloudops --restart unless-stopped -p 3000:3000 -e API_INTERNAL_URL=http://api:4000 -e COOKIE_SECURE=false "$R/cloudops-web:latest"
for i in $(seq 1 24); do
  sleep 10
  if curl -fsS -m 8 http://127.0.0.1:3000/api/wake; then echo " PRET"; break; fi
  [ $((i % 6)) = 0 ] && journal
done
journal
UD
sed -i "s|__BUCKET__|$BUCKET|; s|__REG__|$REG|" "$TMP/ud.sh"
AMI=$(aws ssm get-parameter --name /aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64 --query Parameter.Value --output text)
python3 - "$TMP" "$AMI" "$SGAPP" <<'PY'
import base64, json, sys
d, ami, sg = sys.argv[1:]
json.dump({
  "ImageId": ami, "InstanceType": "t3.small", "SecurityGroupIds": [sg],
  "IamInstanceProfile": {"Name": "LabInstanceProfile"},
  "MetadataOptions": {"HttpTokens": "required"},
  "BlockDeviceMappings": [{"DeviceName": "/dev/xvda", "Ebs": {"VolumeSize": 12, "VolumeType": "gp3", "Encrypted": True, "DeleteOnTermination": True}}],
  "TagSpecifications": [{"ResourceType": "instance", "Tags": [{"Key": "Name", "Value": "cloudops-serveur"}]}],
  "UserData": base64.b64encode(open(d + '/ud.sh', 'rb').read()).decode(),
}, open(d + '/lt.json', 'w'))
PY
if aws ec2 describe-launch-templates --launch-template-names cloudops-lt >/dev/null 2>&1; then
  aws ec2 create-launch-template-version --launch-template-name cloudops-lt --launch-template-data "file://$TMP/lt.json" >/dev/null
else
  aws ec2 create-launch-template --launch-template-name cloudops-lt --launch-template-data "file://$TMP/lt.json" >/dev/null
fi
echo "    cloudops-lt : ok"

echo "7/8 Auto Scaling"
aws s3 rm "s3://$BUCKET/logs/dernier-serveur.txt" >/dev/null 2>&1 || true
NB=$(aws autoscaling describe-auto-scaling-groups --auto-scaling-group-names cloudops-asg --query 'length(AutoScalingGroups)' --output text)
if [ "$NB" = 0 ]; then
  aws autoscaling create-auto-scaling-group --auto-scaling-group-name cloudops-asg \
    --launch-template 'LaunchTemplateName=cloudops-lt,Version=$Latest' --min-size 1 --max-size 4 --desired-capacity 1 \
    --vpc-zone-identifier "$APP1,$APP2" --target-group-arns "$TG" --health-check-type ELB --health-check-grace-period 420
  NOUVEAU=oui
else
  NOUVEAU=non
  # relance : on remplace les serveurs pour qu'ils prennent la nouvelle recette
  for i in $(aws autoscaling describe-auto-scaling-groups --auto-scaling-group-names cloudops-asg --query 'AutoScalingGroups[0].Instances[].InstanceId' --output text); do
    [ "$i" = None ] || aws autoscaling terminate-instance-in-auto-scaling-group --instance-id "$i" --no-should-decrement-desired-capacity >/dev/null
  done
  sleep 60
fi
sains() { aws elbv2 describe-target-health --target-group-arn "$TG" --query "length(TargetHealthDescriptions[?TargetHealth.State=='healthy'])" --output text; }
attendre() { # $1 = nombre de serveurs sains voulu
  local n=0 dernier=-1
  for _ in $(seq 1 48); do
    n=$(sains)
    if [ "$n" != "$dernier" ]; then printf '\n    %s  %s serveur(s) sain(s) sur %s ' "$(date +%H:%M:%S)" "$n" "$1"; dernier=$n; else printf '.'; fi
    if [ "$n" -ge "$1" ]; then echo; return 0; fi
    sleep 15
  done
  echo; aws s3 cp "s3://$BUCKET/logs/dernier-serveur.txt" - 2>/dev/null | tail -45 || true
  stop "les serveurs ne repondent pas. Copie les lignes ci-dessus."
}
# d'abord un seul serveur (il cree les tables), puis le deuxieme dans l'autre zone
if [ "$NOUVEAU" = oui ]; then echo "    premier serveur (4 a 8 minutes)"; attendre 1; fi
aws autoscaling update-auto-scaling-group --auto-scaling-group-name cloudops-asg --min-size 2 --max-size 4 --desired-capacity 2
aws autoscaling put-scaling-policy --auto-scaling-group-name cloudops-asg --policy-name cpu-50 --policy-type TargetTrackingScaling \
  --target-tracking-configuration '{"PredefinedMetricSpecification":{"PredefinedMetricType":"ASGAverageCPUUtilization"},"TargetValue":50.0}' >/dev/null
echo "    deux serveurs, un par zone (4 a 8 minutes)"; attendre 2

echo "8/8 Controle"
CODE=$(curl -s -o /dev/null -w '%{http_code}' -m 20 "http://$DNS/login" || true)
echo "    page de connexion : HTTP $CODE"
cat > "$HOME/acces.txt" <<A
Site : http://$DNS
Email : admin@cloudops.local
Mot de passe : $(lire /cloudops/admin-password)
A
echo
echo "DEPLOIEMENT TERMINE"
echo "Site : http://$DNS"
echo "Pour voir l'email et le mot de passe :  cat ~/acces.txt   (garde-les pour toi)"
echo "Cout : environ 0,15 \$ par heure. Quand tu as fini :  bash 3-nettoyer.sh"
