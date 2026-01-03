const { CosmosClient } = require('@azure/cosmos');
const config = require('./env');

const client = new CosmosClient({
  endpoint: config.cosmos.endpoint,
  key: config.cosmos.key
});

const database = client.database(config.cosmos.database);

// Container references
const containers = {
  users: null,
  mediaItems: null,
  portfolios: null,
  moderationFlags: null
};

// Initialize containers
async function initializeContainers() {
  try {
    if (!config.cosmos.endpoint || !config.cosmos.key) {
      throw new Error('Cosmos DB endpoint and key are required');
    }

    // Create database if it doesn't exist
    try {
      await database.read();
      console.log(`Cosmos DB database '${config.cosmos.database}' exists`);
    } catch (error) {
      if (error.code === 404) {
        console.log(`Creating Cosmos DB database '${config.cosmos.database}'...`);
        await client.databases.createIfNotExists({ id: config.cosmos.database });
        console.log(`Cosmos DB database '${config.cosmos.database}' created`);
      } else {
        throw error;
      }
    }

    // Create containers with partition keys
    const usersContainer = database.container('users');
    const mediaItemsContainer = database.container('mediaItems');
    const portfoliosContainer = database.container('portfolios');
    const moderationFlagsContainer = database.container('moderationFlags');

    // Create containers if they don't exist
    const containerConfigs = [
      { name: 'users', partitionKey: { paths: ['/id'] } },
      { name: 'mediaItems', partitionKey: { paths: ['/artistId'] } },
      { name: 'portfolios', partitionKey: { paths: ['/artistId'] } },
      { name: 'moderationFlags', partitionKey: { paths: ['/mediaId'] } }
    ];

    for (const containerConfig of containerConfigs) {
      const container = database.container(containerConfig.name);
      try {
        await container.read();
        console.log(`Cosmos DB container '${containerConfig.name}' exists`);
      } catch (error) {
        if (error.code === 404) {
          console.log(`Creating Cosmos DB container '${containerConfig.name}'...`);
          await database.containers.createIfNotExists({
            id: containerConfig.name,
            partitionKey: containerConfig.partitionKey
          });
          console.log(`Cosmos DB container '${containerConfig.name}' created`);
        } else {
          console.error(`Error checking container '${containerConfig.name}':`, error.message);
        }
      }
    }

    // Store container references
    containers.users = usersContainer;
    containers.mediaItems = mediaItemsContainer;
    containers.portfolios = portfoliosContainer;
    containers.moderationFlags = moderationFlagsContainer;

    console.log('Cosmos DB containers initialized successfully');
  } catch (error) {
    console.error('Error initializing Cosmos DB containers:', error);
    throw error;
  }
}

module.exports = {
  client,
  database,
  containers,
  initializeContainers
};

