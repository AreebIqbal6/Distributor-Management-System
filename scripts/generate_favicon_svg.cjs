const fs = require('fs');
const b64 = fs.readFileSync('C:/Users/ESHOP/Downloads/DMS LOGO.png').toString('base64');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 761 761">
  <image href="data:image/png;base64,${b64}" width="761" height="761"/>
</svg>`;
fs.writeFileSync('C:/Users/ESHOP/.gemini/antigravity/scratch/Shaheen-Traders-POS/public/favicon.svg', svg);
console.log('favicon.svg successfully written');
