import mongoose from "mongoose";

export default async function connectDb(): Promise<void> {
    const connectionString: string | undefined = process.env.MONGODB_CONNECTION_URL ?? 'mongodb+srv://ayesadesuntechnology:Desun%40123@cluster0.t2rhave.mongodb.net/compare_pro';
    
    if (!connectionString) {
        throw new Error("Invalid db connection string");
    }

    try {
        await mongoose.connect(connectionString);
        console.log("mongo db connection successfull!")
    } catch (err) {
        console.error("Mongo DB connection err: ", err);
        process.exit(1);
    }
}

export async function disconnectDb() {
    try {
        await mongoose.disconnect();
        console.log("db disconnected");
    } catch (e) {
        console.error("err: ", e);
    }
}