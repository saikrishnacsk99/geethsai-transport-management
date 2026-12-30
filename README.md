# GeethSai Transport Management

A small transport operations dashboard built with React + Vite and an Express API. The app is packaged as one Docker image and listens on port **8080**.

> The vehicle locations, speed and progress are simulated demo data. This project does not connect to real GPS devices and does not use a database. Data resets when the container restarts.

## 1. AWS values already placed in the configuration

| Setting | Value |
|---|---|
| AWS account | `678716369479` |
| AWS region | `ap-south-1` (Mumbai) |
| ECR repository | `geethsairepo` |
| ECR image URI prefix | `678716369479.dkr.ecr.ap-south-1.amazonaws.com/geethsairepo` |
| Container name | `transport-dashboard` |
| Container port | `8080` |
| ECS task family (manual deployment template) | `geethsai-transport-task` |
| CloudWatch log group | `/ecs/geethsai-transport` |

The GitHub repository owner/name is intentionally left as a placeholder in the OIDC trust policy. It must match your actual GitHub owner and repository exactly.

## 2. Project structure

```text
geethsai-transport-management/
├── .github/workflows/deploy.yml
├── aws-iam/
│   ├── ecr-push-policy.json
│   ├── ecs-task-execution-trust-policy.json
│   └── github-oidc-trust-policy.template.json
├── ecs-task-definition.json
├── src/
│   ├── main.jsx
│   └── styles.css
├── server/index.js
├── .dockerignore
├── .gitignore
├── Dockerfile
├── docker-compose.yml
├── index.html
├── package.json
└── vite.config.js
```

## 3. Run locally

Requirements: Docker Desktop or Docker Engine.

```bash
docker build -t geethsai-transport .
docker run --rm -p 8080:8080 --name transport-dashboard geethsai-transport
```

Open `http://localhost:8080`.

Health endpoint: `http://localhost:8080/api/health`

Stop the container with `Ctrl+C` if run in the foreground. For detached mode:

```bash
docker run -d -p 8080:8080 --name transport-dashboard geethsai-transport
docker logs -f transport-dashboard
docker stop transport-dashboard
docker rm transport-dashboard
```

You can also run:

```bash
docker compose up --build
```

## 4. Create ECR repository

Create a private ECR repository named `geethsairepo` in `ap-south-1`, or verify it using AWS CLI:

```bash
aws ecr describe-repositories \
  --repository-names geethsairepo \
  --region ap-south-1
```

If it does not exist:

```bash
aws ecr create-repository \
  --repository-name geethsairepo \
  --image-scanning-configuration scanOnPush=true \
  --region ap-south-1
```

## 5. GitHub Actions: build and push only

Workflow file: `.github/workflows/deploy.yml`.

On every push to `main`, it:
1. Checks out source.
2. Assumes your AWS IAM role using GitHub OIDC.
3. Logs in to ECR.
4. Builds the Docker image.
5. Pushes an immutable-by-convention commit-SHA tag to ECR.
6. Stops. It does **not** register a task definition or update ECS.

GitHub repository secret required:

| Secret | Value |
|---|---|
| `AWS_ROLE_TO_ASSUME` | ARN of the IAM role created for GitHub Actions |

No AWS access key or secret access key is needed in GitHub.

### Create GitHub OIDC provider in AWS IAM

In IAM → Identity providers → Add provider:
- Provider type: OpenID Connect
- Provider URL: `https://token.actions.githubusercontent.com`
- Audience: `sts.amazonaws.com`

Only create this provider if it does not already exist in the AWS account.

### Create the GitHub Actions IAM role

Create an IAM role with web identity / GitHub OIDC as its trusted entity. Use the trust policy template in `aws-iam/github-oidc-trust-policy.template.json`, replacing:
- `YOUR_GITHUB_OWNER` with your GitHub username or organization.
- `YOUR_REPOSITORY` with the exact repository name.

Example subject format:
`repo:my-github-user/geethsai-transport-management:ref:refs/heads/main`

Attach the permissions in `aws-iam/ecr-push-policy.json` to this role. Example role name: `GitHubActionsECRRole`.

Copy the role ARN to GitHub → repository Settings → Secrets and variables → Actions → New repository secret:
- Name: `AWS_ROLE_TO_ASSUME`
- Value: the actual ARN of your role.

The role policy is restricted to pushing to the `geethsairepo` repository. The workflow needs no ECS permissions.

## 6. Manual ECS Fargate deployment (not run by GitHub Actions)

Prerequisites:
- An ECS cluster exists.
- A Fargate service is created in a VPC/subnets.
- A task execution role exists and has the AWS-managed `AmazonECSTaskExecutionRolePolicy` attached.
- CloudWatch log group `/ecs/geethsai-transport` exists in `ap-south-1`.
- The service security group allows inbound TCP 8080 only from your trusted test source, or from an Application Load Balancer security group.
- The task definition's execution role ARN is valid in your account.

Create log group if needed:

```bash
aws logs create-log-group \
  --log-group-name /ecs/geethsai-transport \
  --region ap-south-1
```

### Task definition template

`ecs-task-definition.json` has your account, region, repository, container name and port filled in. Before registering it:
1. Confirm the role `ecsTaskExecutionRole` exists. If your role has a different name, update `executionRoleArn`.
2. Replace `REPLACE_WITH_COMMIT_SHA` with the tag of the image you want to deploy.
3. Register a new revision:

```bash
aws ecs register-task-definition \
  --cli-input-json file://ecs-task-definition.json \
  --region ap-south-1
```

Then update the existing ECS service to use the new task-definition revision, or select the revision in the ECS console and update the service. GitHub Actions does not do this.

### Get the image URI

In GitHub Actions, open the successful run and expand the “Build and push Docker image” step. It prints the full image URI. Or copy the image tag from ECR.

Example format (replace the tag with the real commit SHA):

```text
678716369479.dkr.ecr.ap-south-1.amazonaws.com/geethsairepo:<commit-sha>
```

## 7. Important notes

- This setup does not require a `k8s-ops` server, EKS, kubectl, eksctl or Helm.
- ECS Fargate runs the container; it does not require you to manage EC2 container hosts.
- For a first lab, avoid creating a NAT Gateway unless your design needs one; NAT Gateway and load balancers can add cost.
- A public IP and inbound port 8080 can be used for a short test only if the security group source is restricted. For a production setup, use an Application Load Balancer with HTTPS and do not expose the task directly.
- Fargate tasks, public IPv4 addresses, CloudWatch logs, load balancers and data transfer may incur AWS charges. Stop/delete unused resources after your lab.
