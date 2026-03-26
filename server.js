const express = require('express');
const path = require('path');
const app = express();

const PORT = process.env.PORT || 3000;
const root = path.join(__dirname);

app.use(express.static(root));

app.get('*', (req, res) => {
  res.sendFile(path.join(root, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
