import type { Flashcard } from "@/types";

export const cards: Flashcard[] = [
  {
    c: "Decision",
    f: "Queue for decoupling vs notification fan-out",
    b: "SQS: one consumer per message, durable buffer, pull based.\nSNS: push to many subscribers, no storage of its own.\nSNS + SQS (fan-out): every service gets its own durable queue.",
  },
  {
    c: "Decision",
    f: "SQS vs Kinesis Data Streams",
    b: "SQS: the message is consumed and deleted, no replay.\nKinesis: records retained (up to 365 days), multiple consumers with independent checkpoints, replay, and ordering per shard.",
  },
  {
    c: "Decision",
    f: "Multi-AZ vs read replica on RDS",
    b: "Multi-AZ: synchronous standby, automatic failover, not readable. It serves availability.\nRead replica: asynchronous, readable, manual promotion. It serves read scaling and cross-Region DR.",
  },
  {
    c: "Decision",
    f: "Storage: EBS vs EFS vs S3 vs instance store",
    b: "EBS: block, single AZ, single instance (Multi-Attach only on io1/io2).\nEFS: shared NFS, multi-AZ, elastic.\nS3: objects, eleven nines of durability, HTTP API.\nInstance store: ephemeral local NVMe, minimum latency.",
  },
  {
    c: "Decision",
    f: "S3 classes by access pattern",
    b: "Standard: frequent access.\nIntelligent-Tiering: unknown pattern.\nStandard-IA: infrequent, multi-AZ.\nOne Zone-IA: infrequent and reproducible.\nGlacier Instant Retrieval: rare, millisecond restore.\nGlacier Flexible Retrieval: minutes to hours.\nDeep Archive: 12 hours, lowest cost.",
  },
  {
    c: "Decision",
    f: "CloudFront vs Global Accelerator",
    b: "CloudFront: caches HTTP/HTTPS content at the edge, ideal for static assets and streaming.\nGlobal Accelerator: two static anycast IPs, TCP and UDP, no caching, regional failover in seconds.",
  },
  {
    c: "Decision",
    f: "EBS volume types",
    b: "gp3: general purpose, 3,000 baseline IOPS independent of size.\nio2 Block Express: up to 256,000 IOPS, sub-millisecond latency.\nst1: throughput-optimized HDD for sequential access.\nsc1: cold HDD, lowest cost.",
  },
  {
    c: "Decision",
    f: "Compute pricing models",
    b: "On-Demand: no commitment.\nSavings Plans: hourly spend commitment, flexible (Compute also covers Fargate and Lambda).\nReserved Instances: deepest discount, locked family and Region.\nSpot: up to 90% off, interruptible.\nDedicated Hosts: BYOL licensing and isolation.",
  },
  {
    c: "Decision",
    f: "Secrets and parameters",
    b: "Secrets Manager: managed automatic rotation, RDS integration, charged per secret.\nSSM Parameter Store: parameter hierarchy, SecureString with KMS, free standard tier, no native rotation.",
  },
  {
    c: "Decision",
    f: "Identity: who is authenticating?",
    b: "Cognito: end users of web and mobile apps, social sign-in.\nIAM Identity Center: employees, SSO across accounts.\nManaged Microsoft AD: domain join and AD trusts.\nAD Connector: proxy to on-premises AD, no trust support.",
  },
  {
    c: "Decision",
    f: "Security: which service detects what",
    b: "GuardDuty: threats from logs and traffic, agentless.\nInspector: CVEs on EC2, ECR, Lambda.\nMacie: sensitive data in S3.\nConfig: configuration compliance over time.\nSecurity Hub: aggregates findings.\nDetective: forensic investigation.",
  },
  {
    c: "Decision",
    f: "Security group vs network ACL",
    b: "Security group: resource level (ENI), stateful, allow rules only.\nNetwork ACL: subnet level, stateless, allow and deny, evaluated in rule-number order.",
  },
  {
    c: "Decision",
    f: "VPC endpoints",
    b: "Gateway endpoint: S3 and DynamoDB only, via route table, free.\nInterface endpoint (PrivateLink): private ENI in each AZ, works with most services, hourly plus per-GB charge.",
  },
  {
    c: "Decision",
    f: "Disaster recovery strategies",
    b: "Backup and restore: RPO/RTO in hours, minimum cost.\nPilot light: data replicated, compute switched off.\nWarm standby: scaled-down environment always running.\nMulti-site active-active: near-zero RTO/RPO, maximum cost.",
  },
  {
    c: "Decision",
    f: "Bringing data into AWS: which service",
    b: "DataSync: recurring sync from NAS or file servers to S3, EFS, FSx.\nStorage Gateway: ongoing NFS, SMB, iSCSI or VTL access backed by S3.\nSnow Family: physical transfer from hundreds of TB to PB.\nTransfer Family: managed SFTP, FTPS, FTP endpoints.\nDMS: databases, with SCT when the engine changes.\nAlways do the math: TB divided by available bandwidth.",
  },
  {
    c: "Decision",
    f: "Purpose-built databases",
    b: "Relational: RDS, Aurora.\nKey-value: DynamoDB.\nIn-memory: ElastiCache (Redis when replication or persistence is needed, Memcached for a simple cache).\nDocument: DocumentDB.\nGraph: Neptune.\nWide-column: Keyspaces.\nData warehouse: Redshift.\nSearch and logs: OpenSearch.",
  },
  {
    c: "Numbers",
    f: "What each spend commitment covers",
    b: "Compute Savings Plans: EC2 in any family and Region, Fargate, Lambda.\nEC2 Instance Savings Plans: one family in one Region, larger discount.\nReserved Instances: EC2, and the only option for RDS, Redshift, ElastiCache, OpenSearch.\nDynamoDB: reserved capacity purchased separately.\nSpot: no commitment, interruptible with two minutes notice.",
  },
  {
    c: "Decision",
    f: "Analytics: which engine",
    b: "Athena: ad hoc SQL over S3, billed by bytes scanned.\nRedshift: data warehouse for recurring OLAP queries.\nEMR: managed Hadoop and Spark, task nodes on Spot.\nGlue: serverless ETL and Data Catalog.\nData Firehose: managed stream delivery.\nOpenSearch: full-text search and log analytics.\nQuickSight: dashboards and BI.",
  },
  {
    c: "Decision",
    f: "Route 53 routing policies",
    b: "Simple: one record.\nWeighted: percentages (canary releases).\nLatency: fastest response.\nFailover: active/passive with health checks.\nGeolocation: based on user country.\nGeoproximity: shift traffic between Regions.\nMultivalue: several healthy IPs.",
  },
  {
    c: "Numbers",
    f: "Thresholds and limits to remember",
    b: "S3 upload: multipart required above 5 GB, single object max 5 TB.\nLambda: 15-minute maximum timeout, /tmp up to 10 GB.\nSQS: retention from 1 minute to 14 days, message up to 256 KB.\nKinesis: 1 MB/s write and 2 MB/s read per shard.\nRDS automated backups: 35-day maximum retention.",
  },
  {
    c: "Numbers",
    f: "Minimum storage duration of S3 classes",
    b: "Standard-IA and One Zone-IA: 30 days minimum and 128 KB minimum object size.\nGlacier Instant Retrieval: 90 days.\nGlacier Flexible Retrieval: 90 days.\nDeep Archive: 180 days.\nDeleting before the minimum still incurs the remaining charge.",
  },
  {
    c: "Numbers",
    f: "The exam in numbers",
    b: "SAA-C03: 65 questions, 130 minutes, scaled score 100-1000 with 720 to pass.\nOnly 50 questions are scored, 15 are unscored and are not identified.\nDomains: secure 30%, resilient 26%, high-performing 24%, cost-optimized 20%.\nScoring is compensatory: you do not need to pass each domain, only the exam overall.",
  },
  {
    c: "Method",
    f: "Answer formats and strategy",
    b: "Multiple choice: 1 correct out of 4.\nMultiple response: 2 or more correct out of 5 or more, with no partial credit.\nUnanswered questions count as incorrect and there is no penalty for guessing, so never leave one blank.\nOn multiple response, first eliminate what is certainly false, then check your picks are complementary rather than alternatives.",
  },
  {
    c: "Method",
    f: "How to read a scenario question",
    b: "1. Find the constraint keyword: MOST cost-effective, LEAST operational overhead, highly available, lowest latency.\n2. Identify what is non-negotiable (RPO, compliance, protocol).\n3. Eliminate the options that fail the constraint, then pick the one that matches the keyword.",
  },
  {
    c: "Method",
    f: "Recurring wording signals",
    b: '"Least operational overhead" ⇒ managed or serverless service.\n"Most cost-effective" ⇒ Spot, archive classes, free endpoints.\n"Without changing the application" ⇒ DAX, RDS Proxy, CloudFront.\n"Single-digit millisecond" ⇒ DynamoDB.\n"Microsecond" ⇒ DAX or ElastiCache.',
  },
  {
    c: "Method",
    f: "Classic traps",
    b: "The Multi-AZ standby serves no read traffic.\nNAT gateways are zonal: one per AZ.\nS3 replication requires versioning.\nRDS automated backups die with the instance.\nCluster placement groups live in a single AZ.\nSecurity groups have no deny rules.\nVPC peering is not transitive.",
  },
];
