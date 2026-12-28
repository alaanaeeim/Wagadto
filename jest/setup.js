/* eslint-env jest */
jest.mock('react-native-bootsplash', () => ({
  hide: jest.fn().mockResolvedValue(),
  isVisible: jest.fn(),
  useHideAnimation: jest.fn().mockReturnValue({
    container: {},
    logo: { source: 0 },
    brand: { source: 0 },
  }),
}));

// Tests never talk to the real Supabase project: start signed out.
jest.mock('../src/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: jest.fn().mockResolvedValue({ data: { session: null } }),
      onAuthStateChange: jest.fn(() => ({
        data: { subscription: { unsubscribe: jest.fn() } },
      })),
      signInWithPassword: jest.fn(),
      signOut: jest.fn().mockResolvedValue({ error: null }),
    },
    from: jest.fn(),
  },
}));

// No camera in tests.
jest.mock('react-native-vision-camera', () => ({
  Camera: () => null,
  useCameraPermission: () => ({
    hasPermission: false,
    canRequestPermission: false,
    requestPermission: jest.fn(),
  }),
}));

jest.mock('@react-native-clipboard/clipboard', () => ({
  __esModule: true,
  default: { setString: jest.fn() },
}));

const mockStored = new Map();
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getAllKeys: async () => [...mockStored.keys()],
    getItem: async key => mockStored.get(key) ?? null,
    setItem: async (key, value) => mockStored.set(key, value),
    removeItem: async key => mockStored.delete(key),
    removeMany: async keys => keys.forEach(k => mockStored.delete(k)),
  },
}));

jest.mock('react-native-nitro-image', () => ({
  Images: {
    createBlankImageAsync: jest.fn(),
    loadFromEncodedImageDataAsync: jest.fn(),
    loadFromResourcesAsync: jest.fn(),
  },
}));
