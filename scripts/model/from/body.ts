/** The organs of the human body. See human-atlas.ts for where the shapes come from. */
import * as THREE from 'three';
import { atlas, clay, part, split, type Raw } from './human-atlas.ts';

const cm = (n: number) => n / 100;
export default async () => {
  const { shape } = await atlas(), her = await atlas('female'), scene = new THREE.Group();
  const bone = clay('#c3ae84', 0.6), gristle = clay('#b9cdd1', 0.5), lung = clay('#d3757a', 0.55), tube = clay('#e3d3bd', 0.45), red = clay('#c22323', 0.42), blue = clay('#3560b8', 0.42);

  // Bones. The front of the ribs and of the skull goes when it is opened, so that the organs show.
  const soft = /cartilage|disk/i, bones = (p: Raw) => (p.system === 'skeletal' || /lacrimal bone/.test(p.name)) && !soft.test(p.name) && !/gingiva|fibularis|iliotibial|tibialis|subscapularis|levator/i.test(p.name);
  const chest = (p: Raw) => /rib$|sternum|Manubrium|Xiphoid|clavicle/.test(p.name), lid = (p: Raw) => /Frontal bone|parietal bone|temporal bone|Occipital bone|Sphenoid|Ethmoid/.test(p.name);
  const rest = await shape((p) => bones(p) && !chest(p) && !lid(p), 40000), [ribsFront, ribsBack] = split(await shape(chest, 13000), (p) => p.z - cm(-2.5)), [top, base] = split(await shape(lid, 11000), (p) => p.y - cm(163.4));
  part(scene, 'skeleton', [rest, bone], [ribsBack, bone], [base, bone], [await shape(/^Intervertebral disk/, 5000), gristle]);
  part(scene, 'skeleton_front', [ribsFront, bone], [top, bone], [await shape(/costal cartilage/, 3000), gristle]);

  const cortex = /gyrus|occipital lobe|parietal lobule|insula/i, near = (p: Raw) => p.system === 'nervous';
  part(scene, 'brain', [await shape((p) => near(p) && cortex.test(p.name), 13000), clay('#d08f88', 0.55)], [await shape(/^Cerebellum$/, 2600), clay('#c98a86', 0.6)], [await shape(/^(Midbrain|Pons|Medulla oblongata)$/, 1400), clay('#e8cda6', 0.55)]);

  // Her ribs are his, made smaller by this much and moved: turned round, it puts her lungs into his chest.
  // Her chest is deeper than his: without this her lungs would come out between his ribs.
  const slim = new THREE.Matrix4().makeTranslation(0, cm(130), cm(-7)).multiply(new THREE.Matrix4().makeScale(0.92, 0.95, 0.86)).multiply(new THREE.Matrix4().makeTranslation(0, cm(-130), cm(7.6)));
  const fit = (g: THREE.BufferGeometry) => g.applyMatrix4(new THREE.Matrix4().makeTranslation(-0.00066, 0.121, -0.08587).multiply(new THREE.Matrix4().makeScale(0.8751, 0.8751, 0.8751)).invert()).applyMatrix4(slim);
  const [cutLung, backLung] = split(fit(await her.shape(/^(Left|Lingula).*bronchopulmonary segment/, 7000)), (p) => p.z - cm(1));
  part(scene, 'lungs', [fit(await her.shape(/^Right.*bronchopulmonary segment/, 7000)), lung], [backLung, lung], [await shape(/^(Trachea|Left main bronchus|Right main bronchus proper|Cricoid cartilage|Thyroid cartilage)$/, 5000), tube]);
  // His branches of the left lung are a little too wide for her lung.
  const twigs = (await shape(/^(Left|Superior lingular|Inferior lingular).*bronchial tree$/, 5000)).applyMatrix4(new THREE.Matrix4().makeTranslation(cm(4), cm(131), cm(-2)).multiply(new THREE.Matrix4().makeScale(0.82, 0.82, 0.82)).multiply(new THREE.Matrix4().makeTranslation(cm(-4), cm(-131), cm(2))));
  part(scene, 'lungs_open', [twigs, tube]);
  part(scene, 'lungs_front', [cutLung, lung]);
  part(scene, 'heart', [await shape(/^Wall of (ventricle|left atrium|right atrium)$/, 8000), clay('#a82a2a', 0.45)]);

  const [domeFront, domeBack] = split(await shape(/^Diaphragm$/, 5000), (p) => p.z - cm(3)), muscle = clay('#b5564a', 0.6);
  part(scene, 'diaphragm', [domeBack, muscle]); part(scene, 'diaphragm_front', [domeFront, muscle]);
  part(scene, 'foodpipe', [await shape(/^Esophagus$/), clay('#d98f6c', 0.55)]);
  part(scene, 'liver', [await shape(/^Hepatovenous segment|^Caudate lobe of liver$/, 9000), clay('#7e2f22', 0.42)]);
  part(scene, 'gallbladder', [await shape(/^Gallbladder$/, 900), clay('#5d8a3a', 0.4)]);
  part(scene, 'stomach', [await shape(/^Stomach$/), clay('#dc8a78', 0.45)]);
  part(scene, 'pancreas', [await shape(/^Pancreas$/, 2000), clay('#e3b566', 0.55)]);
  part(scene, 'smallintestine', [await shape(/^Duodenum$|of (ileum|jejunum)$|^Ileocecal junction$/, 15000), clay('#d98a70', 0.45)]);
  part(scene, 'largeintestine', [await shape(/^(Ascending|Transverse|Descending) colon$|^Rectum$|^Appendix$/, 9000), clay('#a95a41', 0.5)]);
  part(scene, 'kidneys', [await shape(/^(Left|Right) kidney$/), clay('#8c2f2b', 0.42)], [await shape(/^(Left|Right) ureter$/), clay('#e4c46c', 0.5)]);
  part(scene, 'bladder', [await shape(/^Urinary bladder$/), clay('#e4b34c', 0.45)]);

  const arm = 'axillary|brachial|radial|ulnar', leg = 'common iliac|external iliac|internal iliac|femoral|popliteal|anterior tibial|posterior tibial', both = (names: string, end: string) => new RegExp(`^(Left|Right) (${names}) ${end}$`);
  const away = new RegExp(`^(Ascending aorta|Arch of aorta|Descending aorta|Brachiocephalic artery|Celiac trunk|Trunk of (left|right) renal artery|Inferior mesenteric artery)$|${both(`common carotid|internal carotid|external carotid|subclavian|${arm}|${leg}`, 'artery').source}`);
  const home = new RegExp(`^(Superior vena cava|Inferior vena cava|Hepatic portal vein)$|${both(`brachiocephalic|internal jugular|subclavian|renal|axillary|basilic|cephalic|${leg}|great saphenous`, 'vein').source}`);
  // The lungs' own vessels carry the other blood: the artery blue, the veins red.
  part(scene, 'arteries', [await shape(away, 15000), red], [await shape(/^(Pulmonary trunk|Left pulmonary artery|Right pulmonary artery)$/, 1500), blue]);
  part(scene, 'veins', [await shape(home, 16000), blue], [await shape(/^(Left|Right) (superior|inferior) pulmonary vein$/, 1500), red]);
  return { scene, animations: [] };
};
