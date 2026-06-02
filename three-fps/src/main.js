import { Game } from "./Game.js";

const game = new Game(document.getElementById("app"));
game.start().catch((err) => {
  console.error("Failed to start three-fps:", err);
});
