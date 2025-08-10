export const liquidGlassFrag = `
// Liquid Glass — SkSL runtime effect
// Inspired by Apple Liquid Glass.

const float PI = 3.14159265359;
const int BLUR_STEPS = 12;
const int MAX_RECTS = 4;

// Global uniforms
uniform float2   u_size;             // (w,h) px
uniform float4   uBounds;            // [minX,minY,maxX,maxY] px

uniform float    uBlendPx;           // smooth-union width (px)
uniform float    uRefractStrength;
uniform float    uDistortFalloffPx;
uniform float    uDistortExponent;

uniform float    uRadialBlurPx;      // px, 0 = off
// Additional blur controls
uniform float    uBackgroundBlur;    // background blur intensity
uniform float    uEdgeBlur;          // edge blur intensity
uniform float    uGlassBlur;         // glass surface blur
uniform float    uBlurQuality;       // blur quality multiplier

uniform float    uSpecAngle;
uniform float    uSpecStrength;
uniform float    uSpecPower;
uniform float    uSpecWidthPx;

uniform float    uLightbandOffsetPx;
uniform float    uLightbandWidthPx;
uniform float    uLightbandStrength;
uniform float3   uLightbandColor;

uniform float    uAAPx;
uniform float    uRectCount;         // actual rects in use

// Per-rect data (centre.xy in px, size.zw in px), corner radii (px), tints (rgb + a)
uniform float4   uRect0;  uniform float uCorner0;  uniform float4 uTintColor0;
uniform float4   uRect1;  uniform float uCorner1;  uniform float4 uTintColor1;
uniform float4   uRect2;  uniform float uCorner2;  uniform float4 uTintColor2;
uniform float4   uRect3;  uniform float uCorner3;  uniform float4 uTintColor3;

// Background color for the effect (fallback)
uniform float3   uBackgroundColor;
// Background image sampler (provided from React Native Skia)
uniform shader   uTex;

// helpers
float px(float v) { return v / u_size.y; }
float2 R = float2(1.0); // placeholder, keep usage consistent (we use u_size directly)

// sample background - use provided image shader (uTex).
// uv is normalized (0..1); convert to pixel coords expected by child shader.
float3 bg(float2 uv){
    float2 cl = clamp(uv, float2(0.0), float2(1.0));
    float2 p = cl * u_size; // pixel coordinates
    half4 texC = uTex.eval(p);
    return float3(texC.rgb);
}

// getters to emulate the GLSL getRect/getCorner/getTint
float4 getRect(int i){
    if (i==0) return uRect0;
    if (i==1) return uRect1;
    if (i==2) return uRect2;
    return uRect3;
}
float getCorner(int i){
    if (i==0) return uCorner0;
    if (i==1) return uCorner1;
    if (i==2) return uCorner2;
    return uCorner3;
}
float4 getTint(int i){
    if (i==0) return uTintColor0;
    if (i==1) return uTintColor1;
    if (i==2) return uTintColor2;
    return uTintColor3;
}

// rounded rect SDF
float sdRoundRect(float2 p, float2 hsz, float r){
    float2 q = abs(p) - (hsz - float2(r));
    float2 mx = max(q, float2(0.0));
    return length(mx) + min(max(q.x,q.y), 0.0) - r;
}

// polynomial smooth min (IQ)
float sminPoly(float a, float b, float k){
    float h = clamp(0.5 + 0.5*(b - a)/k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
}

// Compute smooth-union distance field at a given normalized uvCenter
float sdfUnionAt(float2 uvCenter){
    float k = px(uBlendPx);
    int cnt = int(uRectCount + 0.001);
    float dU = 0.0;
    for (int i = 0; i < MAX_RECTS; ++i) {
        if (i >= cnt) continue;
        float4 r = getRect(i);
        float2 hsz = (r.zw * 0.5) / u_size.y;
        float2 posN = (r.xy - 0.5 * u_size) / u_size.y;
        float di = sdRoundRect(uvCenter - posN, hsz, getCorner(i) / u_size.y);
        if (i == 0) dU = di; else dU = sminPoly(dU, di, k);
    }
    return dU;
}

// radial blur sampling around uv (uses u_texture_input)
// Enhanced radial blur with quality control
float3 radialBlur(float2 uv, float radiusPx){
    if (radiusPx < 0.5) return bg(uv);
    float3 sum = bg(uv);
    float nr = px(radiusPx * uBlurQuality);
    int cnt = 1;
    
    // Fixed loop bounds with quality-based sampling
    float qualityFactor = clamp(uBlurQuality, 0.5, 2.0);
    
    for (int ring = 1; ring <= 6; ++ring) {
        // Skip rings based on quality to simulate fewer rings
        if (float(ring) > 4.0 * qualityFactor) continue;
        
        float rad = nr * float(ring) / 6.0;
        
        for (int j = 0; j < BLUR_STEPS; ++j) {
            // Skip samples based on quality
            if (float(j) >= float(BLUR_STEPS) * qualityFactor) continue;
            
            float a = float(j) * 2.0 * PI / float(BLUR_STEPS);
            float2 offs = float2(cos(a), sin(a)) * rad;
            sum += bg(uv + offs);
            cnt += 1;
        }
    }
    return sum / float(cnt);
}

// Edge-specific blur for glass boundaries
float3 edgeBlur(float2 uv, float intensity, float edgeDistance){
    if (intensity < 0.1) return bg(uv);
    float blurAmount = intensity * (1.0 - smoothstep(0.0, px(20.0), abs(edgeDistance)));
    return radialBlur(uv, blurAmount);
}

// Glass surface blur with directional component
float3 glassBlur(float2 uv, float intensity, float2 direction){
    if (intensity < 0.1) return bg(uv);
    float3 sum = bg(uv);
    float nr = px(intensity * uBlurQuality);
    int cnt = 1;
    
    // Directional blur samples with quality control
    float qualityFactor = clamp(uBlurQuality, 0.5, 2.0);
    
    for (int i = 1; i <= 4; ++i) {
        if (float(i) > 3.0 * qualityFactor) continue;
        
        float2 offset = direction * nr * float(i) / 4.0;
        sum += bg(uv + offset);
        sum += bg(uv - offset);
        cnt += 2;
    }
    return sum / float(cnt);
}

// entry point — fragCoord is in device (pixel) coords
half4 main(float2 fragCoord) {
    // Pixel-space frag
    float2 fragPx = fragCoord;

    // Bounds passthrough: if outside uBounds, sample original texture and return
    // uBounds is [minX,minY,maxX,maxY] in px
    if (fragPx.x < uBounds.x || fragPx.x > uBounds.z ||
        fragPx.y < uBounds.y || fragPx.y > uBounds.w) {
        float2 uv = fragPx / u_size;
        float3 c = bg(uv);
        return half4(c, 1.0);
    }

    // normalized uv (0..1)
    float2 uv0 = fragPx / u_size;
    // uv center in normalized coords but centered by screen height (like original)
    float2 uvCenter = (fragPx - 0.5 * u_size) / u_size.y;

    // union SDF + store individual distances
    float k = px(uBlendPx);
    int cnt = int(uRectCount + 0.001); // defensive
    float dU = 0.0;
    float d[MAX_RECTS];

    for (int i = 0; i < MAX_RECTS; ++i) {
        if (i >= cnt) {
            d[i] = 1e5;
            continue;
        }
        float4 r = getRect(i); // r = (cx, cy, w, h) in px
        // convert sizes/positions to normalized coordinates consistent with uvCenter
        float2 hsz = (r.zw * 0.5) / u_size.y;          // half-size in normalized (relative to height)
        float2 posN = (r.xy - 0.5 * u_size) / u_size.y; // centre position normalized (relative to height)
        d[i] = sdRoundRect(uvCenter - posN, hsz, getCorner(i) / u_size.y);
        if (i == 0) dU = d[i];
        else dU = sminPoly(dU, d[i], k);
    }

    // anti-aliased mask (inside glass)
    float mask = smoothstep(px(uAAPx), -px(uAAPx), dU);

    // surface gradient (normal) via finite differences on SDF
    float eps = px(1.0);
    float dUx_p = sdfUnionAt(uvCenter + float2(eps, 0.0));
    float dUx_m = sdfUnionAt(uvCenter - float2(eps, 0.0));
    float dUy_p = sdfUnionAt(uvCenter + float2(0.0, eps));
    float dUy_m = sdfUnionAt(uvCenter - float2(0.0, eps));
    float2 grad = normalize(float2(dUx_p - dUx_m, dUy_p - dUy_m) + 1e-6);
    
    // refraction offset
    float falloff = smoothstep(-px(uDistortFalloffPx), 0.0, dU);
    float2 off = grad * pow(falloff, uDistortExponent) * uRefractStrength * mask * 0.01;

    // Enhanced glass rendering with multiple blur types
    float3 glassBase = bg(uv0 + off * 0.6); // Base background
    
    // Apply background blur if enabled
    if (uBackgroundBlur > 0.1) {
        glassBase = radialBlur(uv0 + off * 0.6, uBackgroundBlur);
    }
    
    // Apply edge blur near glass boundaries
    if (uEdgeBlur > 0.1) {
        float3 edgeBlurred = edgeBlur(uv0 + off * 0.6, uEdgeBlur, dU);
        glassBase = mix(glassBase, edgeBlurred, mask);
    }
    
    // Apply glass surface blur with directional component
    if (uGlassBlur > 0.1) {
        float3 surfaceBlurred = glassBlur(uv0 + off * 0.6, uGlassBlur, grad);
        glassBase = mix(glassBase, surfaceBlurred, mask * 0.7);
    }
    
    // Apply radial blur as final touch
    if (uRadialBlurPx > 0.5) {
        glassBase = mix(glassBase, radialBlur(uv0 + off * 0.6, uRadialBlurPx), mask);
    }

    // tint blend (soft-max / weighted mixture)
    float3 accum = float3(0.0);
    float wSum = 0.0;
    for (int i = 0; i < MAX_RECTS; ++i) {
        if (i >= cnt) break;
        float w = exp(-d[i] / k);
        float4 tint = getTint(i); // rgb + strength (a)
        float3 mixed = mix(glassBase, tint.xyz, tint.w);
        accum += mixed * w;
        wSum += w;
    }
    float3 glass = accum / max(wSum, 1e-6);

    // specular rim
    float3 N3 = normalize(float3(grad, 0.6));
    float3 L1 = normalize(float3(cos(uSpecAngle), sin(uSpecAngle), 0.5));
    float3 L2 = normalize(float3(-cos(uSpecAngle), -sin(uSpecAngle), 0.5));
    float rim = smoothstep(px(-uSpecWidthPx), 0.0, dU);
    glass += (pow(max(dot(N3, L1), 0.0), uSpecPower) +
              pow(max(dot(N3, L2), 0.0), uSpecPower)) * uSpecStrength * rim;

    // light band
    float lb = smoothstep(0.0, px(uLightbandWidthPx), dU + px(uLightbandOffsetPx));
    glass += uLightbandColor * lb * uLightbandStrength;

    // Outside glass areas, return transparent
    if (mask < 0.01) {
        return half4(0.0, 0.0, 0.0, 0.0);
    }
 
    // Edge intensity for alpha shaping
    float edgeIntensity = smoothstep(0.0, px(uDistortFalloffPx), abs(dU));

    // Specular highlights and light bands
    float specular = (pow(max(dot(N3, L1), 0.0), uSpecPower) +
                     pow(max(dot(N3, L2), 0.0), uSpecPower)) * uSpecStrength * rim;
    float lightBand = lb * uLightbandStrength;
    float3 glassHighlights = uLightbandColor * (specular + lightBand);

    // Compose final glass color: refracted/blurred base + tints + highlights
    float3 finalColor = clamp(glass + glassHighlights, 0.0, 1.0);

    // Alpha within glass area (slightly stronger towards center)
    float alpha = clamp(mask * (0.35 + 0.45 * (1.0 - edgeIntensity)), 0.0, 1.0);
    return half4(finalColor, alpha);
}

`;
