// Every line Chris wrote for Tax Papí in the plan must be in the game word for word. Run: node tests/voice.js
const fs = require('fs'), path = require('path'), rd = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const norm = t => t.replace(/\\u(?:\{([0-9a-fA-F]+)\}|([0-9a-fA-F]{4}))/g, (_, a, b) => String.fromCodePoint(parseInt(a || b, 16))).replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\\'/g, "'").replace(/…/g, '...').replace(/\*/g, '').replace(/\$\{[^}'"]*\}/g, '#').replace(/\$X/g, '#').replace(/\$1,200|\bBrayden|\bKayleigh|\bcook(?= filed)/g, '#').replace(/\s+/g, ' ');
const game = norm(rd('index.html') + rd('engine.js') + rd('moments.js') + rd('games.js') + rd('chase.js')), plan = rd('UPDATE-1-PLAN.md'), miss = [];
const lines = [...plan.matchAll(/\*"([^*]+)"\*/g)].map(m => m[1]);
for (const l of lines) { const n = norm(l).replace(/^"|"$/g, ''); if (!game.includes(n)) miss.push(l); }
console.log(lines.length + ' written lines, ' + miss.length + ' not word for word'); miss.forEach(m => console.log(' - ' + m)); if (miss.length) process.exitCode = 1;
