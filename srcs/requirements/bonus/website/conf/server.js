const express = require('express')
const path = require('path')
const app = express()
const port = 3000

// Serve static files (CSS)
app.use(express.static(__dirname))

// Serve the main HTML page
app.get('/', (req, res) => {
	res.sendFile(path.join(__dirname, 'index.html'))
})

app.listen(port, '0.0.0.0', () => {
	console.log(`CV Website listening on port ${port}`)
})
