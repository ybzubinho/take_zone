// queues/postQueue.ts
import { Queue } from 'bullmq';
import IORedis from 'ioredis';

const redisUrl = process.env.REDIS_URL;
if(!redisUrl) {
    throw new Error("REDIS_URL is not defined in environment variables");
}

const connection = new IORedis(redisUrl, {
    maxRetriesPerRequest: null,
    enableReadyCheck: true,
});

// Create a single shared queue instance
export const postQueue = new Queue('postQueue', { connection });