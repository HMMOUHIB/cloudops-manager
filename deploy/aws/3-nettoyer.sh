#!/bin/bash
# CloudOps Manager, etape 8 : arreter tout ce qui coute a l'heure.
# Garde le reseau, les security groups, les images, les secrets et la base (arretee).
# Pour reconstruire :  bash 2-serveurs.sh
set -uo pipefail
export AWS_REGION=us-east-1 AWS_DEFAULT_REGION=us-east-1 AWS_PAGER=""
vide() { [ -z "$1" ] || [ "$1" = None ]; }
read -rp "Supprimer serveurs, load balancer et NAT, et arreter la base ? (oui/non) " R
[ "$R" = oui ] || { echo "Rien n'a ete touche."; exit 0; }
VPC=$(aws ec2 describe-vpcs --filters Name=tag:Name,Values=cloudops-vpc --query 'Vpcs[0].VpcId' --output text)
vide "$VPC" && { echo "ARRET : cloudops-vpc introuvable"; exit 1; }

echo "1/4 Serveurs"
compte() { aws autoscaling describe-auto-scaling-groups --auto-scaling-group-names cloudops-asg --query 'length(AutoScalingGroups)' --output text; }
if [ "$(compte)" != 0 ]; then
  aws autoscaling delete-auto-scaling-group --auto-scaling-group-name cloudops-asg --force-delete
  for _ in $(seq 1 40); do [ "$(compte)" = 0 ] && break; printf '.'; sleep 10; done; echo
fi
echo "2/4 Load balancer"
ALB=$(aws elbv2 describe-load-balancers --names cloudops-alb --query 'LoadBalancers[0].LoadBalancerArn' --output text 2>/dev/null)
if ! vide "$ALB"; then aws elbv2 delete-load-balancer --load-balancer-arn "$ALB"; aws elbv2 wait load-balancers-deleted --load-balancer-arns "$ALB"; fi
TG=$(aws elbv2 describe-target-groups --names cloudops-tg --query 'TargetGroups[0].TargetGroupArn' --output text 2>/dev/null)
vide "$TG" || { sleep 10; aws elbv2 delete-target-group --target-group-arn "$TG"; }
echo "3/4 NAT gateway et son adresse IP"
for t in cloudops-rtb-private1-us-east-1a cloudops-rtb-private2-us-east-1b; do
  RT=$(aws ec2 describe-route-tables --filters "Name=tag:Name,Values=$t" --query 'RouteTables[0].RouteTableId' --output text)
  aws ec2 delete-route --route-table-id "$RT" --destination-cidr-block 0.0.0.0/0 >/dev/null 2>&1
done
for n in $(aws ec2 describe-nat-gateways --filter "Name=vpc-id,Values=$VPC" Name=state,Values=pending,available --query 'NatGateways[].NatGatewayId' --output text); do
  [ "$n" = None ] && continue
  aws ec2 delete-nat-gateway --nat-gateway-id "$n" >/dev/null; aws ec2 wait nat-gateway-deleted --nat-gateway-ids "$n"
done
for e in $(aws ec2 describe-addresses --filters Name=tag:Name,Values=cloudops-nat-ip --query 'Addresses[].AllocationId' --output text); do
  [ "$e" = None ] || aws ec2 release-address --allocation-id "$e"
done
echo "4/4 Base"
ST=$(aws rds describe-db-instances --db-instance-identifier cloudops-db --query 'DBInstances[0].DBInstanceStatus' --output text 2>/dev/null)
if [ "$ST" = available ]; then aws rds stop-db-instance --db-instance-identifier cloudops-db >/dev/null && echo "    arret demande"; else echo "    etat : ${ST:-absente}"; fi

echo; echo "CONTROLE (tout doit etre a 0)"
echo "  serveurs      : $(aws ec2 describe-instances --filters "Name=vpc-id,Values=$VPC" Name=instance-state-name,Values=pending,running,stopping,stopped --query 'length(Reservations[].Instances[])' --output text)"
echo "  load balancer : $(aws elbv2 describe-load-balancers --query "length(LoadBalancers[?VpcId=='$VPC'])" --output text)"
echo "  NAT           : $(aws ec2 describe-nat-gateways --filter "Name=vpc-id,Values=$VPC" Name=state,Values=pending,available --query 'length(NatGateways)' --output text)"
echo "  adresses IP   : $(aws ec2 describe-addresses --query 'length(Addresses)' --output text)"
echo "AWS redemarre tout seul une base arretee au bout de 7 jours."
