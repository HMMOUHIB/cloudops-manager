# AWS deployment

Scripts for AWS CloudShell, region `us-east-1`. They were run on a Learner Lab account on 1 January 2027, and the infrastructure was removed after the test.

```
Internet -> Application Load Balancer (2 public subnets)
         -> Auto Scaling group, 2 to 4 EC2 (2 private subnets): web :3000 + api :4000 in Docker
         -> RDS PostgreSQL (private subnets)
```

## Before the scripts (console)

1. VPC `cloudops-vpc`: 2 zones, 2 public and 4 private subnets, S3 gateway endpoint.
2. Security groups: `cloudops-alb-sg` (80 from the Internet), `cloudops-app-sg` (3000 from the load balancer), `cloudops-db-sg` (5432 from the servers).
3. RDS PostgreSQL `cloudops-db` in private subnets, database and user `cloudops`.
4. The ZIP of this repository in the bucket `cloudops-code-<account id>`.

## Scripts

| Script | What it does |
|---|---|
| `1-images.sh` | starts a temporary EC2 that builds both Docker images, sends them to ECR and deletes itself |
| `2-serveurs.sh` | NAT gateway, load balancer, launch template, Auto Scaling (health check `/api/wake`, CPU target 50 %) |
| `3-nettoyer.sh` | removes the servers, the load balancer and the NAT gateway; keeps the VPC, the database and the images |

Secrets are generated or typed at run time and kept in Parameter Store. None is in this repository.

Running `2-serveurs.sh` again while the servers exist replaces them.

## Result of 1 January 2027

- 2 healthy servers in 2 zones; sign-in and dashboard worked through the load balancer.
- One server was terminated on purpose: Auto Scaling started another one, and the site answered with the new server. The replacement (about three minutes) was not watched continuously, so "no interruption" is not proven.

## Differences with a production setup

One NAT gateway, database in a single zone, HTTP only, no CDN or WAF. Each API runs its own monitoring timer, so two servers record each sample twice.
