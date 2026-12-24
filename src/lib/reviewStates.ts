/**
 * States that are hard to reach by hand, each opened with an address:
 *   ?noclip       the browser refuses to copy
 *   ?nocodes      a store with nothing verified
 *   ?sample=both  the cart comparison with a sample cart. ?sample=mug is the cart where the code costs more
 *   ?motion=off   no animation, the same as the device's own setting
 */
const has = (key: string) => new URLSearchParams(location.search).has(key);

export const reviewStates = {
  copyBlocked: () => has('noclip'),
  noCodes: () => has('nocodes'),
  motionOff: () => new URLSearchParams(location.search).get('motion') === 'off',
  sampleCart: () => {
    const sample = new URLSearchParams(location.search).get('sample');
    return sample === 'mug' || sample === 'both' ? sample : null;
  },
};
