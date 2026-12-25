/**
 * cureLinks.js — "Test Your Crop" cure / advice links, keyed by the exact
 * class name the model returns (see ml-service/predict.py labels).
 *
 * Fill in a URL from a trusted source (e.g. an agriculture university or
 * government advisory page). Leave a value empty ('') to hide the button.
 * Do not add dosages here.
 */
export const CURE_LINKS = {
  // Disease model (chilli)
  'Cercospora Leaf Spot': 'https://agritech.tnau.ac.in/crop_protection/chilli_diseases_5.html',
  'Healthy': '',
  'Mites and Thrips': 'https://agritech.tnau.ac.in/crop_protection/crop_prot_crop_insect-veg_chillies_pest%26disease.html',
  'Nutritional': 'http://celkau.in/crops/vegetables/chilli/deficiency.php',
  'Powdery Mildew': 'https://agritech.tnau.ac.in/crop_protection/chilli_diseases_3.html',

  // Nutrient model
  'Iron Deficiency': 'http://celkau.in/crops/vegetables/chilli/deficiency.php',
  'Magnesium Deficiency': 'http://celkau.in/crops/vegetables/chilli/deficiency.php',
  'Nitrogen Deficiency': 'http://celkau.in/crops/vegetables/chilli/deficiency.php',
  'Potassium Deficiency': 'http://celkau.in/crops/vegetables/chilli/deficiency.php',
  'Zinc Deficiency': 'http://celkau.in/crops/vegetables/chilli/deficiency.php',
}
