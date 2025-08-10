export const testShaderFrag = `
uniform float2 u_size;
uniform float3 uColor;

half4 main(float2 fragCoord) {
    float2 uv = fragCoord / u_size;
    
    // Create a simple circle in the center
    float2 center = float2(0.5, 0.5);
    float dist = distance(uv, center);
    
    if (dist < 0.3) {
        return half4(uColor, 0.8);
    }
    
    return half4(0.0, 0.0, 0.0, 0.0); // Transparent
}
`;
