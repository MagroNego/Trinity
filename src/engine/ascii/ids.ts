/**
 * Quem é cada amostra da imagem: material (10 bits) e objeto (14 bits), em três canais de 8.
 *   r: os 8 bits baixos do material
 *   g: os 2 altos do material e, por cima deles, os 6 baixos do objeto
 *   b: os 8 altos do objeto
 * A célula guarda só os dois primeiros, nos canais b e a do glifo: bastam para achar o material e para separar objetos vizinhos.
 */
export const MAX_MATERIALS = 1024, MAX_OBJECT = 0x3fff;
export const packId = (material: number, object: number): [number, number, number] => [material & 255, ((material >> 8) & 3) | ((object & 63) << 2), (object >> 6) & 255];
/** O que a célula lembra de quem é dona dela: material e a parte baixa do objeto. */
export const keyOf = (material: number, object: number): number => { const [r, g] = packId(material, object); return r + g * 256; };

/** Para os shaders. `rowOf` recebe os dois canais do material, de 0 a 1, e devolve a linha dele na textura de materiais. */
export const ID_GLSL = /* glsl */ `
#define ROW_MASK ${MAX_MATERIALS - 1}
vec3 packId(int material, int object) { return vec3(float(material & 255), float(((material >> 8) & 3) | ((object & 63) << 2)), float((object >> 6) & 255)) / 255.0; }
int rowOf(vec2 id) { ivec2 v = ivec2(id * 255.0 + 0.5); return v.x + (v.y & 3) * 256; }
int objectOf(vec2 id) { ivec2 v = ivec2(id * 255.0 + 0.5); return (v.x >> 2) + v.y * 64; }
`;
