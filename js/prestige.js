import {createInitialGameState} from './game-state.js';
export function createPrestigeState(state){const prestige=state.prestige+1;return createInitialGameState({prestige,power:1+prestige*2,bossWarnings:state.bossWarnings||0})}
