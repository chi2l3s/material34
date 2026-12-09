import {watchResponsiveLayout} from './layout.js';
import {initDock} from './dock.js';
import {initFluidControls} from './gesture.js';
import {initToastOrigins} from './morph.js';
export function initLivingMotion(){initDock();initFluidControls();initToastOrigins();watchResponsiveLayout(document.getElementById('qtags'))}
