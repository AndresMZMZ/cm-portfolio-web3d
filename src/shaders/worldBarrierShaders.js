export const worldBarrierVertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const worldBarrierFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform float uFlowSpeed;
  uniform vec3 uBaseColor;
  uniform vec3 uVeinColor;
  uniform vec2 uImpactUv;
  uniform float uImpactTime;
  uniform float uImpactStrength;
  uniform float uImpactRadius;
  uniform float uImpactDuration;
  uniform float uBarrierRadius;
  uniform float uBarrierHeight;
  varying vec2 vUv;

  float rootLine(float phase, float width) {
    float distanceToRoot = abs(sin(phase));
    return 1.0 - smoothstep(width, width * 2.8, distanceToRoot);
  }

  void main() {
    float angle = vUv.x * 6.2831853;
    float height = vUv.y;
    float time = uTime * uFlowSpeed;

    float broadSway = sin(
      height * 6.0 - time * 0.8 + sin(angle * 4.0 + time * 0.25) * 0.8
    );
    float fineSway = sin(
      height * 15.0 - time * 1.1 + sin(angle * 9.0 - time * 0.35) * 0.55
    );
    float branchMask =
      0.3 + 0.7 * smoothstep(
        -0.5,
        0.65,
        sin(height * 4.3 + angle * 5.0 - time * 0.45)
      );

    float trunkPhase =
      angle * 12.0 + broadSway * 1.6 + fineSway * 0.5;
    float branchPhase =
      angle * 30.0 +
      sin(height * 9.0 - time * 1.05 + sin(angle * 8.0 + height * 4.0) * 0.8) * 1.3 +
      fineSway * 0.55;
    float tendrilPhase =
      angle * 54.0 +
      sin(height * 14.0 - time * 1.25 + sin(angle * 13.0 - height * 6.0) * 0.7) * 1.0 +
      sin(height * 25.0 - time * 0.9) * 0.35;

    float trunks = rootLine(trunkPhase, 0.075);
    float branches = rootLine(branchPhase, 0.05) * branchMask;
    float tendrils = rootLine(tendrilPhase, 0.032) * (0.25 + branchMask * 0.75);
    float broadPhase =
      angle * 5.0 + sin(height * 5.0 - time * 0.6 + sin(angle * 3.0) * 1.2);
    float broadVeins = rootLine(broadPhase, 0.12);
    float energy = clamp(
      trunks * 0.9 + branches * 0.75 + tendrils * 0.5 + broadVeins * 0.55,
      0.0,
      1.0
    );
    float pulse =
      0.72 + 0.28 * sin(time * 2.0 + angle * 3.0 + height * 7.0);

    float verticalFade =
      smoothstep(0.0, 0.16, vUv.y) *
      (1.0 - smoothstep(0.84, 1.0, vUv.y));
    vec3 color =
      uBaseColor * (0.6 + energy * 0.25) +
      uVeinColor * energy * pulse * 1.45;
    float alpha = uOpacity * verticalFade * (0.3 + energy * 0.7);

    vec2 impactOffset = abs(vUv - uImpactUv);
    impactOffset.x = min(impactOffset.x, 1.0 - impactOffset.x);
    vec2 impactPosition = vec2(
      impactOffset.x * 6.2831853 * uBarrierRadius,
      impactOffset.y * uBarrierHeight
    );
    float impactDistance = length(impactPosition);
    float impactAge = max(uTime - uImpactTime, 0.0);
    float impactFade =
      1.0 - smoothstep(uImpactDuration * 0.55, uImpactDuration, impactAge);
    float impactExtent = uImpactRadius * (0.8 + 0.2 * min(impactAge, 1.0));
    float impactMask =
      (1.0 - smoothstep(impactExtent * 0.7, impactExtent, impactDistance)) *
      impactFade * uImpactStrength;
    float impactAngle = atan(impactPosition.y, impactPosition.x);
    float radialFractures = rootLine(
      impactAngle * 9.0 + sin(impactAngle * 3.0 + impactDistance * 0.012) * 0.7,
      0.055
    );
    float branchingFractures = rootLine(
      impactAngle * 17.0 + impactDistance * 0.018 +
        sin(impactAngle * 5.0) * 0.8,
      0.04
    );
    float webFractures = rootLine(
      impactDistance * 0.05 + impactAngle * 3.0 +
        sin(impactAngle * 7.0) * 0.45,
      0.05
    );
    float fractures = clamp(
      (radialFractures * 0.9 + branchingFractures * 0.75 +
        webFractures * 0.55) * impactMask,
      0.0,
      1.0
    );
    float impactCore =
      (1.0 - smoothstep(8.0, 28.0, impactDistance)) *
      impactFade * uImpactStrength;
    vec3 crackColor = mix(uVeinColor, vec3(0.9, 0.98, 1.0), 0.35);
    color += crackColor * (fractures * 1.8 + impactCore * 1.2);
    alpha = clamp(alpha + fractures * 0.72 + impactCore * 0.35, 0.0, 1.0);

    gl_FragColor = vec4(color, alpha);
  }
`;
