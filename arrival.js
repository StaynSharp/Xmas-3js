import {skylineFor,loadSkyline} from './destinations.js';
import {hasCoordinates} from './route.js';

export async function arrivalFor(place) {
  if (!hasCoordinates(place)) return null;
  const featured = skylineFor(place);
  if (featured) return loadSkyline(featured);
  const [{heritageFor},{signatureFor}]=await Promise.all([import('./heritage.js'),import('./signature.js')]);
  const saved = signatureFor(place) || heritageFor(place);
  if (saved) return saved;
  const {collectionFor}=await import('./collection.js');
  const dedicated=await collectionFor(place);
  if(dedicated)return dedicated;
  const [{cityRecipe},{regional}] = await Promise.all([import('./city-recipe.js'),import('./regional.js')]);
  const recipe = await cityRecipe(place);
  if (!recipe) return null;
  return {skyline:'geo-'+recipe.seed,label:'Winter impression',source:recipe.source,
    recipe,build:()=>regional(recipe)};
}

// Bound both data fetches and dynamic module loading. A retry starts a fresh lookup.
export async function loadArrival(place) {
  let timer;
  try {
    return await Promise.race([arrivalFor(place),new Promise(resolve=>{timer=setTimeout(resolve,20000,null);})]);
  } catch { return null; }
  finally { clearTimeout(timer); }
}
