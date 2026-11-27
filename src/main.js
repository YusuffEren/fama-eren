import './styles/main.css';
import { LibrarySceneController } from './three/libraryScene.js';
import { LibraryUI } from './ui/libraryUI.js';
import { libraryStore } from './state/libraryStore.js';

const canvas = document.getElementById('library-canvas');

let ui = null;

const sceneController = new LibrarySceneController(canvas, {
  onHover: (meta) => ui?.handleHover(meta),
  onSelect: (meta) => ui?.handleSelect(meta),
  onPointerMove: (x, y) => ui?.handlePointerMove(x, y)
});

ui = new LibraryUI(sceneController);

// Initial build of the Yearly Goal Shelf & atmosphere mood
const initialState = libraryStore.state;
sceneController.rebuildGoalShelf(
  initialState.goalCount,
  initialState.goalSlots,
  initialState.ownerName,
  initialState.year
);
sceneController.applyMood(initialState.mood);

if (initialState.initialized) {
  sceneController.setIntroOrbit(false);
  sceneController.flyToPreset('goal');
} else {
  sceneController.setIntroOrbit(true);
}
