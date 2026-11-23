// The Hamptons: start the shared engine with this world.
import world from './world.js';
import { startGame } from '../../engine/game.js';
startGame(world, document.getElementById('game'));
