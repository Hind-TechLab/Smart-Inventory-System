// Bundles three.js + the addons used by the presentation into one classic
// script (window.THREE) so index.html also works when opened from disk.
import * as THREE_NS from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
window.THREE = Object.assign({}, THREE_NS, { OrbitControls, RoomEnvironment, RoundedBoxGeometry });
