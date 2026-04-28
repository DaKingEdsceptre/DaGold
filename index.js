const { Client, GatewayIntentBits } = require('discord.js');
const fs = require('fs');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

const token = process.env.TOKEN;

// Load or create XP data
let xp = {};
if (fs.existsSync('./xp.json')) {
  xp = JSON.parse(fs.readFileSync('./xp.json'));
}

// Cooldown system (anti-spam)
const cooldown = new Set();

client.on('messageCreate', (message) => {
  if (message.author.bot) return;

  const userId = message.author.id;

  // Initialize user
  if (!xp[userId]) {
    xp[userId] = { points: 0, level: 1 };
  }

  // XP cooldown (1 message per 10 sec)
  if (!cooldown.has(userId)) {
    xp[userId].points += 10;
    cooldown.add(userId);

    setTimeout(() => {
      cooldown.delete(userId);
    }, 10000);
  }

  let needed = xp[userId].level * 100;

  // Level up
  if (xp[userId].points >= needed) {
    xp[userId].level++;
    xp[userId].points = 0;

    message.channel.send(
      `🎉 ${message.author} leveled up to level ${xp[userId].level}!`
    );
  }

  // SAVE DATA
  fs.writeFileSync('./xp.json', JSON.stringify(xp, null, 2));

  // COMMANDS

  // Leaderboard
  if (message.content === "!leaderboard") {
    let sorted = Object.entries(xp)
      .sort((a, b) => b[1].level - a[1].level || b[1].points - a[1].points)
      .slice(0, 10);

    let text = "🏆 Leaderboard:\n";

    sorted.forEach((user, index) => {
      text += `${index + 1}. <@${user[0]}> - Level ${user[1].level} (${user[1].points} XP)\n`;
    });

    message.channel.send(text);
  }

  // Rank command
  if (message.content === "!rank") {
    const user = xp[userId];

    message.channel.send(
      `📊 ${message.author}\nLevel: ${user.level}\nXP: ${user.points}/${user.level * 100}`
    );
  }
});

client.once('ready', () => {
  console.log(`Logged in as ${client.user.tag}`);
});

client.login(token);
