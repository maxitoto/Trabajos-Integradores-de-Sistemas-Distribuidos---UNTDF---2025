const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { Kafka } = require('kafkajs');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*", // Allow all for now, restrict in production
        methods: ["GET", "POST"]
    }
});

const kafka = new Kafka({
    clientId: 'dashboard-server',
    brokers: ['localhost:9092']
});

const consumer = kafka.consumer({ groupId: 'statistics' });

const run = async () => {
    await consumer.connect();
    console.log('Kafka Consumer connected');

    await consumer.subscribe({ topic: 'eventos-pedidos', fromBeginning: true });

    const assignedPartitions = new Set();

    await consumer.run({
        eachMessage: async ({ topic, partition, message }) => {
            assignedPartitions.add(partition);
            const prefix = `${topic}[${partition} | ${message.offset}] / ${message.timestamp}`;
            const value = message.value.toString();
            console.log(`- ${prefix} ${value}`);

            try {
                const order = JSON.parse(value);
                order.partition = partition;
                if (order.total_price) {
                    order.total_price = order.total_price / 100;
                }
                io.emit('order_event', order);
            } catch (e) {
                console.error('Error parsing message', e);
            }
        },
    });

    io.on('connection', (socket) => {
        console.log('Client connected');
        socket.on('reset_offset', async () => {
            console.log('Resetting offsets to beginning...');
            try {
                // Pause consumer to seek safely
                consumer.pause([{ topic: 'eventos-pedidos' }]);

                for (const partition of assignedPartitions) {
                    consumer.seek({ topic: 'eventos-pedidos', partition, offset: '0' });
                }

                // Resume consumer
                consumer.resume([{ topic: 'eventos-pedidos' }]);
                console.log('Offsets reset successfully');
            } catch (e) {
                console.error('Error resetting offsets', e);
            }
        });
    });
};

run().catch(console.error);

const PORT = process.env.PORT || 3001;

server.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
});
