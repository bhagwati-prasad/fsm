export const CONFIG = {
  SIMULATION_DEFAULTS: {
    mode: 'deterministic',
    seed: 42,
    duration: 60000,
    speed: '1x'
  },
  STORAGE: {
    driver: 'localStorage',
    options: {}
  },
  SNAP_RADIUS: 50,
  GRID_SIZE: 10,
  VALIDATION_MODE: 'strict',
  MAX_COMPONENTS: 500,
  DEBUG: false,
  LOG_EVENTS: false
};
