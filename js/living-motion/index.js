import {watchResponsiveLayout} from './layout.js';
import {initDock} from './dock.js';
import {initFluidControls} from './gesture.js';
export function initLivingMotion(){initDock();initFluidControls();watchResponsiveLayout(document.getElementById('qtags'))}
