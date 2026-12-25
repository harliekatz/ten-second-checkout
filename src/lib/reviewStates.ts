/**
 * States that are hard to reach by hand, each opened with an address:
 *   ?noclip       the browser refuses to copy
 *   ?sample=both  VistaPrint with a sample cart, read from a picture. ?sample=mug is the cart where every code costs more
 *   ?fresh        ignores what this browser kept from an earlier visit
 *   ?motion=off   no animation, the same as the device's own setting
 */
const has = (key: string) => new URLSearchParams(location.search).has(key);

export const reviewStates = {
  fresh: () => has('fresh'),
  copyBlocked: () => has('noclip'),
  motionOff: () => new URLSearchParams(location.search).get('motion') === 'off',
  sampleCart: () => {
    const sample = new URLSearchParams(location.search).get('sample');
    return sample === 'mug' || sample === 'both' ? sample : null;
  },
};
