import type { Concept } from "@/types";

/* ── concept index: frozen for the original bank (CONCEPT_SNAPSHOT) so that
   rewording a question never moves its history to another concept; any
   question not in the snapshot is still indexed from its text. The numbers
   are positions in CONCEPTS: append new concepts at the end, never reorder. */
export const concepts: Concept[] = [
  {
    l: "S3 classes & lifecycle",
    w: ["glacier", "intelligent-tiering", "standard-ia", "one zone", "lifecycle", "deep archive"],
  },
  {
    l: "S3 access & object features",
    w: [
      "access point",
      "object lambda",
      "presigned",
      "byte-range",
      "s3 select",
      "batch operations",
      "requester pays",
      "object lock",
      "block public access",
      "storage lens",
    ],
  },
  {
    l: "EBS volumes & snapshots",
    w: ["ebs", "gp3", "gp2", "io2", "st1 ", "sc1", "snapshot", "multi-attach", "instance store"],
  },
  { l: "EFS & FSx", w: ["efs", "fsx", "lustre", "ontap", "openzfs", "smb", "nfs"] },
  {
    l: "Hybrid storage & transfer",
    w: [
      "storage gateway",
      "datasync",
      "snowball",
      "snowcone",
      "snowmobile",
      "transfer family",
      "file gateway",
      "tape gateway",
      "volume gateway",
    ],
  },
  {
    l: "RDS & Aurora",
    w: ["rds", "aurora", "multi-az", "read replica", "backtrack", "rds proxy", "rds custom"],
  },
  { l: "DynamoDB", w: ["dynamodb", "dax", "global tables", "partition key", "adaptive capacity"] },
  { l: "Caching & in-memory", w: ["elasticache", "redis", "memcached", "cache hit", "in-memory"] },
  {
    l: "Purpose-built databases",
    w: ["neptune", "documentdb", "keyspaces", "timestream", "redshift"],
  },
  { l: "Database migration", w: ["dms", "schema conversion", "heterogeneous", "homogeneous"] },
  {
    l: "EC2 purchasing & families",
    w: [
      "savings plan",
      "reserved instance",
      "spot",
      "dedicated host",
      "instance family",
      "memory-optimized",
      "capacity reservation",
      "hibernation",
      "graviton",
      "outposts",
    ],
  },
  {
    l: "Auto Scaling",
    w: [
      "auto scaling",
      "target tracking",
      "scheduled scaling",
      "predictive scaling",
      "warm pool",
      "lifecycle hook",
      "launch template",
      "instance refresh",
      "scale horizontally",
      "scale out",
      "vertically",
    ],
  },
  {
    l: "HPC & instance placement",
    w: ["placement group", "elastic fabric", "node-to-node", "hpc"],
  },
  {
    l: "Load balancing",
    w: [
      "load balancer",
      " nlb",
      " alb",
      "target group",
      "sticky session",
      "cross-zone",
      "deregistration",
      "server name indication",
      "x-forwarded-for",
    ],
  },
  {
    l: "Serverless compute",
    w: ["lambda", "fargate", "provisioned concurrency", "beanstalk", "aws batch"],
  },
  { l: "Containers", w: ["amazon ecs", "amazon eks", "container", "amazon ecr"] },
  {
    l: "Messaging & events",
    w: [
      "sqs",
      "sns",
      "eventbridge",
      "amazon mq",
      "fifo",
      "dead-letter",
      "long polling",
      "fan-out",
      "step functions",
    ],
  },
  { l: "API Gateway", w: ["api gateway", "usage plan", "rest api"] },
  {
    l: "Streaming & ingestion",
    w: ["kinesis", "firehose", "amazon msk", "shard", "enhanced fan-out"],
  },
  {
    l: "Analytics & data lakes",
    w: ["athena", "glue", "amazon emr", "lake formation", "quicksight", "parquet", "data catalog"],
  },
  {
    l: "CloudFront & edge",
    w: ["cloudfront", "edge location", "origin shield", "lambda@edge", "price class", "cache key"],
  },
  {
    l: "Global Accelerator & DNS",
    w: [
      "global accelerator",
      "route 53",
      "routing",
      "alias record",
      "geoproximity",
      "traffic flow",
      "resolver",
    ],
  },
  {
    l: "VPC design & routing",
    w: [
      "subnet",
      "route table",
      "nat gateway",
      "internet gateway",
      "cidr",
      "network acl",
      "security group",
      "flow logs",
      "traffic mirroring",
    ],
  },
  { l: "VPC endpoints & PrivateLink", w: ["endpoint", "privatelink"] },
  {
    l: "Hybrid networking",
    w: [
      "direct connect",
      "site-to-site",
      "vpn",
      "transit gateway",
      "peering",
      "cloudhub",
      "macsec",
    ],
  },
  {
    l: "IAM & access control",
    w: [
      "iam ",
      "permissions boundary",
      "access analyzer",
      "credential report",
      "access advisor",
      "assumerole",
      "session policy",
      "principal",
      "policy simulator",
    ],
  },
  {
    l: "Federation & directories",
    w: ["cognito", "identity center", "active directory", "saml", "federat"],
  },
  {
    l: "Multi-account governance",
    w: [
      "organizations",
      "service control policy",
      "control tower",
      "service catalog",
      "resource access manager",
      "tag policy",
      "consolidated billing",
    ],
  },
  {
    l: "Encryption & KMS",
    w: ["kms", "cloudhsm", "encrypt", "certificate manager", "tls", "envelope", "vault lock"],
  },
  {
    l: "Secrets & Systems Manager",
    w: ["secrets manager", "parameter store", "session manager", "systems manager"],
  },
  {
    l: "Threat detection & audit",
    w: [
      "guardduty",
      "inspector",
      "macie",
      "security hub",
      "detective",
      "cloudtrail",
      "artifact",
      "audit manager",
      "waf",
      "shield",
      "firewall",
    ],
  },
  {
    l: "Monitoring & observability",
    w: ["cloudwatch", "x-ray", "metric filter", "composite alarm", "contributor insights", "alarm"],
  },
  {
    l: "Backup & disaster recovery",
    w: ["backup", "pilot light", "warm standby", "rpo", "rto", "disaster", "replication"],
  },
  {
    l: "Infrastructure as code",
    w: ["cloudformation", "stackset", "drift", "immutable", "golden ami"],
  },
  {
    l: "Cost management tools",
    w: [
      "cost explorer",
      "budgets",
      "cost and usage",
      "compute optimizer",
      "trusted advisor",
      "allocation tag",
    ],
  },
  {
    l: "Data transfer costs",
    w: ["data transfer", "egress", "cross-az", "public ipv4", "transfer acceleration"],
  },
  { l: "Quotas, limits & throttling", w: ["quota", "throttl", "maximum retention", "limit of"] },
];

export const conceptSnapshot =
  "s01:25,28;s02:5,8,14,28,29;s03:2,20,25;s04:13,17,20,22,30;s05:30;s06:22;s07:6,22,23;s08:22,23;s09:25,26;s10:26,32;s11:2,28;s12:1,25,33;s13:30;s14:13,20;s15:25,30;s16:21,22,30;s17:25,26;s18:28,30;s19:22,30;s20:14,15,30,34;s21:28;s22:0,1,28;s23:25;s24:25,26,27,30,33;s25:25,26,32;s26:5,14,28;s27:24,28,32;s28:24,28,35;s29:25,28;s30:14,16,25,28;s31:22;r01:2,5,23,32;r02:2,5,32;r03:5,6,32;r04:5,6,32;r05:16;r06:16;r07:16;r08:11,13,31;r09:22,35;r10:2,6,7,13;r11:2,3,5;r12:21;r13:32;r14:25,32;r15:2,3,5,6,28,32;r16:14,16;r17:2,5,32;r18:11,12,13;r19:5,16,18;r20:13,14,17,26,36;r21:1,3,4,23;r22:16;r23:16,21;r24:14,15;r25:11;r26:13,21;r27:5,14;r28:11,32,36;r29:5,22,30,31;r30:11,30,33;r31:13;r32:30,33;r33:32;p01:5;p02:7;p03:6,7,23;p04:6,18,36;p05:20,35;p06:20,21,28;p07:20,23,35;p08:2,32;p09:2;p10:2;p11:12;p12:3,12;p13:3,26,36;p14:5,6,11;p15:11,31;p16:11,14,17,23;p17:14;p18:19;p19:5,6,8,19;p20:16;p21:21;p22:16,18,36;p23:13,20,21;p24:2,3,5;p25:3,4;p26:10,14;p27:11,13,14,15,30,31;p28:11;p29:7,32;p30:6,8;p31:2,5,9,32;p32:2,6,7,11,32;p33:21,22,24;p34:22,23,24;p35:5,8,18,19;p36:8,19;p37:10,19;p38:8,19;p39:5,7,8,19;c01:10,14;c02:10;c03:0,5;c04:0;c05:0,32;c06:6,10,22,23;c07:23,35;c08:20,35;c09:2,14,31,34;c10:16,34;c11:27;c12:2,32;c13:2,13,22;c14:10,14,15;c15:5,10;c16:5;c17:0,2,32;c18:10;c19:2,10;c20:1,20,35;c21:4,24;c22:0,3;c23:0,5;c24:27,34;c25:2,7,10,28;c26:2,10;c27:13,30;c28:6,11,36;c29:2,5,32,36;c30:5,6,7;c31:5,7,8,10,14;c32:22;c33:17,30,36;c34:20,24,35;s32:28,30;s33:1;s34:2,5,28;s35:2,28;s36:28,32;s37:20,23,28;s38:5,23,28;s39:1,33;s40:14,22,30;s41:25,28,32,33;s42:30;s43:28;p40:5,7,20;p41:20,30,35;p42:14,20;p43:22,24;p44:21,23;p45:5,13,21;p46:13;p47:13,35;p48:24;p49:21,24;p50:21,23,24;p51:22,23,24;c35:5,11;c36:5,6,14;c37:0,5,6;c38:5,8,19;c39:8;c40:5,7,8,10,14;c41:5;c42:5,10;c43:2,5;c44:5;c45:6,10;c46:5,9,10;c47:22,24,35;c48:24,35;c49:22,23,35;c50:20;c51:22,35;c52:24;c53:32;c54:35;c55:13;c56:35;c57:31,35;c58:5,20,23,35;s44:25;s45:25;s46:5,25,30;s47:25;s48:22,29,31;s49:22,23;s50:21,22,24;s51:27,34;s52:25;s53:5,25,35;s54:27,33;s55:1,14,21;r34:31;r35:31;r36:5,19,31;p52:14,16;p53:1,23,25;p54:1,14;p55:1;p56:2,3,32;p57:2,3,12;p58:2,3;p59:2,32;p60:3;p61:0;p62:0,3,4,32;p63:4,32;c59:0,1,34;c60:1,19;c61:0,3,5,30;c62:0;c63:0,1,14;c64:2;p64:10;p65:10,11,22,33;p66:0,11,13;p67:11;p68:13;p69:13,20,28;p70:13;p71:10;p72:11;p73:2,5;p74:2,5;p75:6,14,18;p76:6,19,32;p77:5,32;p78:6,7,18,31;p79:5;p80:5,23;p81:6,8,32;p82:5,16,18,36;p83:18;p84:5,14,18,32;p85:4;p86:9,32;p87:24;p88:21,24;p89:22;p90:22,35;p91:5,21;s56:0,28,33;s57:28;r37:34;r38:16;r39:16;r40:14,17;r41:16";
