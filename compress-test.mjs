import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { draco } from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';

const input = 'public/models/indian_highway_toll_plaza__3d_environment.glb';
const output = 'public/models/toll_plaza_draco_test.glb';

const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    'draco3d.encoder': await draco3d.createEncoderModule()
  });

console.log('Original model reading...');
const document = await io.read(input);

console.log('Draco compression starting...');
await document.transform(draco({ method: 'edgebreaker' }));

console.log('Saving test model...');
await io.write(output, document);

console.log('SUCCESS: Draco test model created!');
