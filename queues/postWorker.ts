import { Worker } from 'bullmq';
import IORedis from 'ioredis';
import FeaturedComparisonModel from '../models/FeaturedComparison.ts';

const redisUrl = process.env.REDIS_URL;
if(!redisUrl) {
    throw new Error("REDIS_URL is not defined in environment variables");
}

const connection = new IORedis(redisUrl, {
    // recommended for some cloud Redis providers to avoid retry issues
    maxRetriesPerRequest: null,
    // keep the default ready check
    enableReadyCheck: true,
});

export const compPostWorker = new Worker(
    'postQueue',
    async (job) => {
        console.log(`🧩 Processing job ${job.id} [${job.name}]`);
        const jobData = job.data;

        const comparison = await FeaturedComparisonModel.findById(jobData.comparisonId);
        if (!comparison) {
            throw new Error(`FeaturedComparison with ID ${jobData.comparisonId} not found`);
        }

        comparison.is_active = true;
        comparison.status = 'published';

        await comparison.save();

        console.log(`✅ FeaturedComparison with ID ${jobData.comparisonId} has been published`);
    },
    { connection }
);

// Optional worker events
compPostWorker.on('completed', (job) => {
    console.log(`🎉 Job ${job.id} completed successfully`);
});

compPostWorker.on('failed', (job, err) => {
    console.error(`💥 Job ${job?.id} failed:`, err);
});