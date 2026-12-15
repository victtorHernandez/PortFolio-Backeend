import express from "express";
import {PrismaClient} from '@prisma/client';


const app = express();

app.use(express.json());

app.post("/post", async (req, res) => {
    const { title, content } = req.body;

    try {
        const post = await Prisma.Prisma.post.create({
            data: {title, content}
        })

        res.status(201).json(post); 

    }catch(error){
        res.json(error.mensage);
    }
    
});


app.listen(3000, () => {
    console.log('Server is running on port 3000');
});