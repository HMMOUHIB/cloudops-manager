#!/bin/bash
# CloudOps Manager, etape 4 : construire les images web et api et les mettre dans ECR.
# A lancer dans CloudShell (us-east-1), apres avoir mis le ZIP du projet dans le bucket S3 :  bash 1-images.sh
# Un serveur EC2 temporaire construit les images puis se supprime tout seul.
set -euo pipefail
export AWS_REGION=us-east-1 AWS_DEFAULT_REGION=us-east-1 AWS_PAGER=""
stop() { echo; echo "ARRET : $*"; exit 1; }

ACC=$(aws sts get-caller-identity --query Account --output text)
REG="$ACC.dkr.ecr.$AWS_REGION.amazonaws.com"
BUCKET="cloudops-code-$ACC"
# le ZIP du projet : deja envoye dans le bucket S3, ou envoye dans CloudShell
aws s3 cp "s3://$BUCKET/" "$HOME/" --recursive --exclude "*" --include "first-nest-js*.zip" --include "cloudops-manager*.zip" --no-progress >/dev/null 2>&1 || true
ZIP=$(ls -t "$HOME"/first-nest-js*.zip "$HOME"/cloudops-manager*.zip 2>/dev/null | head -1 || true)
[ -n "$ZIP" ] || stop "ZIP introuvable. Envoie le ZIP GitHub du projet (cloudops-manager-....zip) dans le bucket $BUCKET, puis relance."

echo "1/5 Depots ECR"
for r in cloudops-api cloudops-web; do
  aws ecr describe-repositories --repository-names "$r" >/dev/null 2>&1 \
    || aws ecr create-repository --repository-name "$r" >/dev/null
  echo "    $r : ok"
done

echo "2/5 Code dans S3 (bucket prive)"
aws s3api head-bucket --bucket "$BUCKET" >/dev/null 2>&1 || aws s3api create-bucket --bucket "$BUCKET" >/dev/null
aws s3 rm "s3://$BUCKET/status.txt" >/dev/null 2>&1 || true
aws s3 cp "$ZIP" "s3://$BUCKET/code.zip" --no-progress >/dev/null
echo "    $BUCKET : ok"

echo "3/5 Reseau"
SUBNET=$(aws ec2 describe-subnets --filters Name=tag:Name,Values=cloudops-subnet-public1-us-east-1a --query 'Subnets[0].SubnetId' --output text)
SG=$(aws ec2 describe-security-groups --filters Name=group-name,Values=cloudops-app-sg --query 'SecurityGroups[0].GroupId' --output text)
[ "$SUBNET" != None ] || stop "subnet public1 introuvable"
[ "$SG" != None ] || stop "cloudops-app-sg introuvable"
echo "    $SUBNET, $SG"

cat > /tmp/build.sh <<'UD'
#!/bin/bash
exec > /var/log/build.log 2>&1
export HOME=/root AWS_DEFAULT_REGION=us-east-1
B=__BUCKET__; R=__REG__
fin() { aws s3 cp /var/log/build.log "s3://$B/build.log"; echo "$1" > /tmp/s; aws s3 cp /tmp/s "s3://$B/status.txt"; shutdown -h now; exit; }
etape() { echo "$1" > /tmp/s; aws s3 cp /tmp/s "s3://$B/status.txt"; }
set -x
# filet de securite : le serveur s'eteint (et se supprime) au bout de 40 minutes quoi qu'il arrive
shutdown -h +40
dnf install -y docker unzip || fin "ECHEC installation de docker"
systemctl start docker || fin "ECHEC demarrage de docker"
aws ecr initiate-layer-upload --repository-name cloudops-api >/dev/null || fin "ECHEC le role du lab ne peut pas ecrire dans ECR"
aws ecr get-login-password | docker login --username AWS --password-stdin "$R" || fin "ECHEC connexion a ECR"
mkdir /build && cd /build && aws s3 cp "s3://$B/code.zip" . && unzip -q code.zip || fin "ECHEC lecture du code"
cd "$(dirname "$(find . -maxdepth 2 -name docker-compose.yml | head -1)")" || fin "ECHEC dossier du projet"
etape "construction de api"
docker build -f apps/api/Dockerfile -t "$R/cloudops-api:latest" . || fin "ECHEC construction de api"
etape "construction de web"
docker build -f apps/web/Dockerfile -t "$R/cloudops-web:latest" . || fin "ECHEC construction de web"
etape "envoi vers ECR"
docker push "$R/cloudops-api:latest" || fin "ECHEC envoi de api"
docker push "$R/cloudops-web:latest" || fin "ECHEC envoi de web"
fin "TERMINE"
UD
sed -i "s|__BUCKET__|$BUCKET|; s|__REG__|$REG|" /tmp/build.sh

echo "4/5 Serveur temporaire (t3.medium)"
AMI=$(aws ssm get-parameter --name /aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64 --query Parameter.Value --output text)
ID=$(aws ec2 run-instances --image-id "$AMI" --instance-type t3.medium --subnet-id "$SUBNET" --security-group-ids "$SG" \
  --associate-public-ip-address --iam-instance-profile Name=LabInstanceProfile \
  --instance-initiated-shutdown-behavior terminate --user-data file:///tmp/build.sh \
  --block-device-mappings 'DeviceName=/dev/xvda,Ebs={VolumeSize=20,VolumeType=gp3,DeleteOnTermination=true}' \
  --metadata-options HttpTokens=required \
  --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value=cloudops-builder-temporaire}]' \
  --query 'Instances[0].InstanceId' --output text)
echo "    $ID : lance"

echo "5/5 Construction (5 a 12 minutes, laisse cette page ouverte)"
LAST=""
for _ in $(seq 1 160); do
  S=$(aws s3 cp "s3://$BUCKET/status.txt" - 2>/dev/null || true)
  if [ "$S" != "$LAST" ] && [ -n "$S" ]; then printf '\n    %s  %s ' "$(date +%H:%M:%S)" "$S"; LAST="$S"; else printf '.'; fi
  case "$S" in
    TERMINE) break ;;
    ECHEC*) echo; aws s3 cp "s3://$BUCKET/build.log" - | tail -40; stop "$S. Copie les lignes ci-dessus." ;;
  esac
  sleep 15
done
[ "$LAST" = TERMINE ] || stop "toujours pas fini apres 40 minutes"
echo; echo
for r in cloudops-api cloudops-web; do
  aws ecr describe-images --repository-name "$r" --image-ids imageTag=latest --query 'imageDetails[0].[repositoryName,imagePushedAt,imageSizeInBytes]' --output text
done
echo "ETAPE 4 TERMINEE : les deux images sont dans ECR, le serveur temporaire se supprime."
