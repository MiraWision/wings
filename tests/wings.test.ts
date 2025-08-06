import { Wing, BaseState, RequestState } from '../src/index';

interface TestState extends BaseState {
  users: string[];
  settings: { theme: string };
  count: number;
}

describe('Wing', () => {
  let wing: Wing<TestState>;

  beforeEach(() => {
    wing = new Wing<TestState>({
      users: [],
      settings: { theme: 'light' },
      count: 0,
      requests: {}
    });
  });

  test('should initialize with provided state', () => {
    const state = wing.getState();
    expect(state.users).toEqual([]);
    expect(state.settings.theme).toBe('light');
    expect(state.count).toBe(0);
  });

  test('should update state with deep merge', () => {
    wing.setState({ count: 5 });
    expect(wing.getState().count).toBe(5);
    expect(wing.getState().settings.theme).toBe('light'); // Other properties preserved
  });

  test('should handle nested state updates', () => {
    wing.setState({
      settings: { theme: 'dark' }
    });
    expect(wing.getState().settings.theme).toBe('dark');
  });

  test('should define and trigger named events', () => {
    const mockCallback = jest.fn();
    
    wing.defineEvent('userAdded', (prev, curr) => 
      curr.users.length > prev.users.length
    );
    
    wing.subscribeToEvent('userAdded', mockCallback);
    
    wing.setState({ users: ['user1'] });
    
    expect(mockCallback).toHaveBeenCalledWith(
      { users: [], settings: { theme: 'light' }, count: 0, requests: {} },
      { users: ['user1'], settings: { theme: 'light' }, count: 0, requests: {} }
    );
  });

  test('should manage request lifecycle', async () => {
    const mockApiCall = jest.fn().mockResolvedValue('success');
    const mockOnSuccess = jest.fn();
    const mockOnError = jest.fn();

    const result = await wing.executeRequest(
      'fetchUsers',
      mockApiCall,
      mockOnSuccess,
      mockOnError
    );

    expect(result).toBe('success');
    expect(mockOnSuccess).toHaveBeenCalledWith('success');
    expect(mockOnError).not.toHaveBeenCalled();
    expect(wing.isRequestSuccess('fetchUsers')).toBe(true);
    expect(wing.isRequestLoading('fetchUsers')).toBe(false);
  });

  test('should handle request errors', async () => {
    const mockApiCall = jest.fn().mockRejectedValue(new Error('API Error'));
    const mockOnSuccess = jest.fn();
    const mockOnError = jest.fn();

    const result = await wing.executeRequest(
      'fetchUsers',
      mockApiCall,
      mockOnSuccess,
      mockOnError
    );

    expect(result).toBe(null);
    expect(mockOnSuccess).not.toHaveBeenCalled();
    expect(mockOnError).toHaveBeenCalledWith('API Error');
    expect(wing.getRequestError('fetchUsers')).toBe('API Error');
    expect(wing.isRequestSuccess('fetchUsers')).toBe(false);
  });

  test('should check request states correctly', () => {
    expect(wing.isRequestLoading('nonexistent')).toBe(false);
    expect(wing.isRequestSuccess('nonexistent')).toBe(false);
    expect(wing.getRequestError('nonexistent')).toBe(null);
    expect(wing.isRequestFinished('nonexistent')).toBe(false);
  });

  test('should handle cache configuration', () => {
    const cachedWing = new Wing<TestState>({
      users: [],
      settings: { theme: 'light' },
      count: 0,
      requests: {}
    }, {
      enabled: true,
      cacheKeys: ['users', 'settings'],
      storageKey: 'test-cache',
      version: '1.0.0'
    });

    expect(cachedWing.isCacheEnabled()).toBe(true);
    expect(cachedWing.getCacheConfig().enabled).toBe(true);
  });

  test('should clear cache', () => {
    const cachedWing = new Wing<TestState>({
      users: [],
      settings: { theme: 'light' },
      count: 0,
      requests: {}
    }, {
      enabled: true,
      cacheKeys: ['users'],
      storageKey: 'test-cache'
    });

    // This should not throw
    expect(() => cachedWing.clearCache()).not.toThrow();
  });

  test('should get named events and subscriptions', () => {
    wing.defineEvent('testEvent', () => true);
    wing.subscribeToEvent('testEvent', jest.fn());

    expect(Object.keys(wing.getNamedEvents())).toContain('testEvent');
    expect(wing.getEventSubscriptions().length).toBe(1);
  });

  test('should unsubscribe from events', () => {
    const mockCallback = jest.fn();
    
    wing.defineEvent('testEvent', () => true);
    wing.subscribeToEvent('testEvent', mockCallback);
    
    expect(wing.getEventSubscriptions().length).toBe(1);
    
    wing.unsubscribeFromEvent('testEvent', mockCallback);
    
    expect(wing.getEventSubscriptions().length).toBe(0);
  });
}); 