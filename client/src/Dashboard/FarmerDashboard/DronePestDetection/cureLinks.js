/**
 * cureLinks.js — "Test Your Crop" cure / advice links, keyed by the exact
 * class name the model returns (see ml-service/predict.py labels).
 *
 * Every link opens the matching section of client/public/chilli-remedies.html.
 * Edit the advice there. Leave a value empty ('') to hide the button.
 */
const REMEDIES_PAGE = '/chilli-remedies.html'

export const CURE_LINKS = {
  // Disease model (chilli)
  'Cercospora Leaf Spot': `${REMEDIES_PAGE}#cercospora`,
  'Healthy': '',
  'Mites and Thrips': `${REMEDIES_PAGE}#mites-thrips`,
  'Nutritional': `${REMEDIES_PAGE}#nutritional`,
  'Powdery Mildew': `${REMEDIES_PAGE}#powdery-mildew`,

  // Nutrient model
  'Iron Deficiency': `${REMEDIES_PAGE}#iron`,
  'Magnesium Deficiency': `${REMEDIES_PAGE}#magnesium`,
  'Nitrogen Deficiency': `${REMEDIES_PAGE}#nitrogen`,
  'Potassium Deficiency': `${REMEDIES_PAGE}#potassium`,
  'Zinc Deficiency': `${REMEDIES_PAGE}#zinc`,
}
