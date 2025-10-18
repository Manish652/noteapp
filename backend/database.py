from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorGridFSBucket

MONGO_URL = "mongodb://localhost:27017"

client = AsyncIOMotorClient(MONGO_URL)
db = client.notes_db           
notes_collection = db.notes    

bucket = AsyncIOMotorGridFSBucket(db, bucket_name="media")
