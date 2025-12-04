const express = require("express");
const { MongoClient } = require("mongodb");

const settings = {
  mongoUrl: process.env.MONGO_URL || "mongodb://localhost:27017/",
  dbName: "todo",
  collectionName: "todos",
  port: Number(process.env.PORT) || 3000,
};

function createApp(todoCollection) {
  const app = express();
  app.use(express.json());

  app.get("/todo", async (req, res) => {
    try {
      const allTodos = await todoCollection.find({}).toArray();
      res.json(allTodos);
    } catch (err) {
      console.error("todo list failure:", err);
      res.status(500).json({ error: "todo list unavailable" });
    }
  });

  app.get("/todo/:id", async (req, res) => {
    const { id } = req.params;
    try {
      const match = await todoCollection.findOne({ id });
      if (!match) {
        return res.status(404).json({ error: "todo not found" });
      }
      res.json(match);
    } catch (err) {
      console.error("single todo failure:", err);
      res.status(500).json({ error: "todo lookup failed" });
    }
  });

  return app;
}

async function bootstrap() {
  try {
    const client = await MongoClient.connect(settings.mongoUrl);
    const database = client.db(settings.dbName);
    const todos = database.collection(settings.collectionName);

    const existing = await todos.estimatedDocumentCount();
    if (existing === 0) {
      await todos.insertMany([
        { id: "1", title: "Buy groceries" },
        { id: "2", title: "Install Aspecto" },
        { id: "3", title: "buy my own name domain" },
      ]);
    }

    const app = createApp(todos);
    app.listen(settings.port, () => {
      console.log(`todo-service active on port ${settings.port}`);
    });
  } catch (err) {
    console.error("fatal startup error:", err);
    process.exit(1);
  }
}

bootstrap();
