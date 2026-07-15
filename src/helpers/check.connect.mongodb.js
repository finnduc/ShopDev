const mongoose = require('mongoose');
const os = require('os');


// check how many connections to the database
const countConnect = () => {
    const numberConnection = mongoose.connections.length;
    console.log('Number of connections::', numberConnection);
}

// check overload connection to database
const checkOverload = () => {
    setInterval(() => {
        const numberConnection = mongoose.connections.length;
        const numCores = os.cpus().length;
        const memoryUsage = process.memoryUsage().rss;
        // Example maximum number of connections based on number of cores
        const maxConnections = numCores * 5;

        console.log(`Memory usage:: ${memoryUsage / 1024 / 1024} MB`);
        console.log(`Active connections:: ${numberConnection}`);

        if(numberConnection > maxConnections) {
            console.log('Connection overload detected!');
        }
    }, _SECONDS); // moniter every 5 seconds
}
module.exports = {
    countConnect,
    checkOverload
};