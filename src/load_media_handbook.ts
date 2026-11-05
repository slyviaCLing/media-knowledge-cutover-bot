console.error(
  "Handbook seeding is disabled: the supplied capability contract has no vector delete operation. " +
  "Provision a collection with a managed cleanup lifecycle outside this demo, then set INFRAI_HANDBOOK_COLLECTION to query it.",
);
process.exitCode = 1;
