import React, { useRef, useState, useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { PerspectiveCamera, Stars, Trail } from '@react-three/drei';
import * as THREE from 'three';
import { GameStatus, ObstacleData } from '../types';
import { LANE_WIDTH, BASE_SPEED, MAX_SPEED, SPEED_INCREMENT, OBSTACLE_SPAWN_RATE, VISIBILITY_DISTANCE, NEON_BLUE, NEON_PINK, NEON_ORANGE, DEEP_PURPLE, GRID_COLOR, GOLD_COLOR, NEON_YELLOW, INVINCIBILITY_DURATION } from '../constants';
import { playCoinSfx, playCrashSfx, playSwipeSfx, playInvincibilityHitSfx } from '../services/audioService';

interface GameSceneProps {
  status: GameStatus;
  onGameOver: (score: number) => void;
  onScoreUpdate: (score: number) => void;
  onSpeedUpdate: (speed: number) => void;
  onCrash: () => void;
  onCollectCoin: () => void;
}

interface SceneryData {
  id: string;
  x: number;
  z: number;
  type: 'statue' | 'pillar';
  scale: number;
  rotationY: number;
}

interface ExplosionData {
    id: string;
    x: number;
    z: number;
    color: string;
}

// --- Vaporwave Assets ---

const RomanBust: React.FC<{ position: [number, number, number], scale: number, rotationY: number }> = ({ position, scale, rotationY }) => {
  return (
    <group position={position} scale={scale} rotation={[0, rotationY, 0]}>
       {/* Head (Abstract Low Poly) */}
       <mesh position={[0, 1.6, 0]}>
         <icosahedronGeometry args={[0.5, 0]} />
         <meshStandardMaterial color="#e0e0e0" roughness={0.2} metalness={0.6} />
       </mesh>
       {/* Neck */}
       <mesh position={[0, 1.0, 0]}>
         <cylinderGeometry args={[0.2, 0.25, 0.5, 8]} />
         <meshStandardMaterial color="#e0e0e0" roughness={0.2} metalness={0.6} />
       </mesh>
       {/* Shoulders/Bust */}
       <mesh position={[0, 0.5, 0]}>
          <boxGeometry args={[1.2, 0.7, 0.5]} />
          <meshStandardMaterial color="#e0e0e0" roughness={0.2} metalness={0.6} />
       </mesh>
       {/* Base */}
       <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[0.4, 0.5, 0.4, 4]} />
          <meshStandardMaterial color="#e0e0e0" roughness={0.2} metalness={0.6} />
       </mesh>
    </group>
  );
};

const GreekPillar: React.FC<{ position: [number, number, number], scale: number, rotationY: number }> = ({ position, scale, rotationY }) => {
    return (
        <group position={position} scale={scale} rotation={[0, rotationY, 0]}>
             {/* Column Shaft */}
             <mesh position={[0, 2, 0]}>
                <cylinderGeometry args={[0.4, 0.4, 4, 12]} />
                <meshStandardMaterial color="#f0f0f0" roughness={0.3} metalness={0.4} />
             </mesh>
             {/* Base */}
             <mesh position={[0, 0.2, 0]}>
                 <boxGeometry args={[1.2, 0.4, 1.2]} />
                 <meshStandardMaterial color="#dcdcdc" roughness={0.3} metalness={0.4} />
             </mesh>
             {/* Capital */}
             <mesh position={[0, 3.8, 0]}>
                 <boxGeometry args={[1.1, 0.4, 1.1]} />
                 <meshStandardMaterial color="#dcdcdc" roughness={0.3} metalness={0.4} />
             </mesh>
        </group>
    )
}

const CarExplosion: React.FC<{ position: [number, number, number] }> = ({ position }) => {
  const group = useRef<THREE.Group>(null);
  
  // Generate random particles once
  const particleData = useMemo(() => {
     const colors = [NEON_BLUE, NEON_PINK, DEEP_PURPLE, '#e0e0e0', '#5a189a'];
     return new Array(40).fill(0).map(() => ({
         velocity: new THREE.Vector3(
            (Math.random() - 0.5) * 12, // Explode outwards X
            (Math.random() * 8) + 4,    // Explode Up Y
            (Math.random() - 0.5) * 12  // Explode outwards Z
         ),
         color: colors[Math.floor(Math.random() * colors.length)],
         scale: 0.2 + Math.random() * 0.4,
         rotationVel: [Math.random() * 5, Math.random() * 5]
     }));
  }, []);

  useFrame((state, delta) => {
    if (!group.current) return;
    
    group.current.children.forEach((mesh, i) => {
        const data = particleData[i];
        if (!data) return;
        
        // Physics
        data.velocity.y -= 25 * delta; // Gravity
        
        mesh.position.x += data.velocity.x * delta;
        mesh.position.y += data.velocity.y * delta;
        mesh.position.z += data.velocity.z * delta;
        
        mesh.rotation.x += data.rotationVel[0] * delta;
        mesh.rotation.y += data.rotationVel[1] * delta;
        
        // Floor bounce
        if (mesh.position.y < 0) {
            mesh.position.y = 0;
            data.velocity.y *= -0.5; // Bounce with dampening
            data.velocity.x *= 0.8;  // Friction
            data.velocity.z *= 0.8;
        }
    });
  });

  return (
    <group position={position} ref={group}>
        {particleData.map((data, i) => (
            <mesh key={i} scale={[data.scale, data.scale, data.scale]} position={[0, 0.5, 0]}>
                <boxGeometry args={[1, 1, 1]} />
                <meshBasicMaterial color={data.color} />
            </mesh>
        ))}
    </group>
  );
};

const ObstacleExplosion: React.FC<{ position: [number, number, number], color: string }> = ({ position, color }) => {
    const group = useRef<THREE.Group>(null);
    
    const particleData = useMemo(() => {
       return new Array(15).fill(0).map(() => ({
           velocity: new THREE.Vector3(
              (Math.random() - 0.5) * 8, 
              (Math.random() * 6) + 2,    
              (Math.random() - 0.5) * 8  
           ),
           // Slightly vary the color brightness or mix with white
           color: Math.random() > 0.8 ? '#ffffff' : color,
           scale: 0.3 + Math.random() * 0.3,
           rotationVel: [Math.random() * 10, Math.random() * 10]
       }));
    }, [color]);
  
    useFrame((state, delta) => {
      if (!group.current) return;
      
      group.current.children.forEach((mesh, i) => {
          const data = particleData[i];
          if (!data) return;
          
          data.velocity.y -= 20 * delta; // Gravity
          
          mesh.position.x += data.velocity.x * delta;
          mesh.position.y += data.velocity.y * delta;
          mesh.position.z += data.velocity.z * delta;
          
          mesh.rotation.x += data.rotationVel[0] * delta;
          mesh.rotation.y += data.rotationVel[1] * delta;
          
          if (mesh.position.y < 0) {
              mesh.position.y = 0;
              data.velocity.y *= -0.4;
              data.velocity.x *= 0.85;
              data.velocity.z *= 0.85;
          }
      });
    });
  
    return (
      <group position={position} ref={group}>
          {particleData.map((data, i) => (
              <mesh key={i} scale={[data.scale, data.scale, data.scale]} position={[0, 0.5, 0]}>
                  <boxGeometry args={[1, 1, 1]} />
                  <meshBasicMaterial color={data.color} />
                  <lineSegments>
                    <edgesGeometry args={[new THREE.BoxGeometry(1, 1, 1)]} />
                    <lineBasicMaterial color="black" linewidth={1} />
                  </lineSegments>
              </mesh>
          ))}
      </group>
    );
};

const Car: React.FC<{ position: [number, number, number], rotation: [number, number, number], isCrashed: boolean, isInvincible: boolean }> = ({ position, rotation, isCrashed, isInvincible }) => {
  const group = useRef<THREE.Group>(null);
  const radius = 0.8;
  const thickness = 0.2;
  const purpleColor = "#5a189a"; // Deep purple for the symbol

  useFrame((state) => {
    if (group.current && !isCrashed) {
        // Floating animation
        group.current.position.y = 0.6 + Math.sin(state.clock.elapsedTime * 4) * 0.1;
        // Subtle tilt based on movement is handled by parent rotation prop
    }
  });

  if (isCrashed) {
    return <CarExplosion position={position} />;
  }

  return (
    <group ref={group} position={position} rotation={rotation}>
        
        {/* --- MEDAL BASE (RIM) --- */}
        <mesh position={[0, 0, 0]}>
            <cylinderGeometry args={[radius, radius, thickness, 48]} />
            <meshStandardMaterial 
                color={isInvincible ? NEON_YELLOW : "#555"} 
                emissive={isInvincible ? NEON_YELLOW : "#000"}
                emissiveIntensity={isInvincible ? 0.8 : 0}
                roughness={0.4} 
                metalness={0.9} 
            />
        </mesh>
        
        {/* --- FACE DESIGNS (Facing Up) --- */}
        <group position={[0, thickness/2 + 0.005, 0]} rotation={[-Math.PI/2, 0, 0]}>
             
             {/* Left Half (Cyan) */}
             <mesh position={[0, 0, 0]}>
                 <circleGeometry args={[radius * 0.9, 32, Math.PI / 2, Math.PI]} />
                 <meshBasicMaterial color={NEON_BLUE} toneMapped={false} />
             </mesh>
             
             {/* Right Half (Pink) */}
             <mesh position={[0, 0, 0]}>
                 <circleGeometry args={[radius * 0.9, 32, -Math.PI / 2, Math.PI]} />
                 <meshBasicMaterial color={NEON_PINK} toneMapped={false} />
             </mesh>

             {/* --- SYMBOL OVERLAY --- */}
             <group position={[0, 0, 0.01]}>
                {/* Center Vertical Bar (The sword/spine) */}
                <mesh position={[0, 0, 0]}>
                    <planeGeometry args={[0.18, radius * 1.6]} />
                    <meshBasicMaterial color={purpleColor} toneMapped={false} />
                </mesh>

                {/* V-Shape / Wings */}
                {/* Left Wing (Angled / ) */}
                <mesh position={[-0.35, 0.25, 0]} rotation={[0, 0, -Math.PI/4]}>
                    <planeGeometry args={[0.15, 0.7]} />
                    <meshBasicMaterial color={purpleColor} toneMapped={false} />
                </mesh>
                
                {/* Right Wing (Angled \ ) */}
                <mesh position={[0.35, 0.25, 0]} rotation={[0, 0, Math.PI/4]}>
                    <planeGeometry args={[0.15, 0.7]} />
                    <meshBasicMaterial color={purpleColor} toneMapped={false} />
                </mesh>

                 {/* Horizontal Bar (Hilt) */}
                 <mesh position={[0, 0.25, 0]}>
                    <planeGeometry args={[0.6, 0.12]} />
                    <meshBasicMaterial color={purpleColor} toneMapped={false} />
                 </mesh>
             </group>
        </group>
        
        {/* Outer Ring Glow */}
        <mesh position={[0, 0, 0]} rotation={[Math.PI/2, 0, 0]}>
            <torusGeometry args={[radius, 0.02, 16, 48]} />
            <meshBasicMaterial color="white" transparent opacity={0.5} />
        </mesh>
      
        {/* Under-glow Light */}
        <pointLight position={[0, -0.5, 0]} color={isInvincible ? NEON_YELLOW : NEON_BLUE} intensity={2} distance={6} />
      
        {/* Trail Effect */}
        <Trail width={1.8} length={8} color={isInvincible ? NEON_YELLOW : NEON_PINK} attenuation={(t) => t * t}>
            <mesh visible={false}>
                <boxGeometry args={[0.1, 0.1, 0.1]} />
            </mesh>
        </Trail>
    </group>
  );
};

const Floor: React.FC<{ speed: number }> = ({ speed }) => {
  const mesh = useRef<THREE.Mesh>(null);
  
  useFrame((state, delta) => {
    if (mesh.current) {
      mesh.current.position.z += speed * 20 * delta;
      if (mesh.current.position.z > 20) {
        mesh.current.position.z = 0;
      }
    }
  });

  return (
    <group>
        {/* Main Grid */}
        <gridHelper 
        ref={mesh as any}
        args={[200, 50, NEON_PINK, GRID_COLOR]} 
        position={[0, 0, 0]} 
        />
        {/* Reflective Floor Plane under grid */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, 0]}>
            <planeGeometry args={[200, 200]} />
            <meshStandardMaterial color={DEEP_PURPLE} roughness={0.1} metalness={0.8} />
        </mesh>
    </group>
  );
};

const MovingObstacle: React.FC<{ data: ObstacleData }> = ({ data }) => {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
      if (data.type === 'coin' && meshRef.current) {
          meshRef.current.rotation.y += delta * 3;
          meshRef.current.position.y = 1 + Math.sin(state.clock.elapsedTime * 5) * 0.2;
      }
  });

  if (data.type === 'coin') {
    return (
        <group position={[data.x, 0, data.z]}>
            <mesh ref={meshRef} position={[0, 1, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.5, 0.5, 0.1, 16]} />
                <meshStandardMaterial 
                    color={GOLD_COLOR} 
                    emissive={GOLD_COLOR} 
                    emissiveIntensity={0.6}
                    metalness={1} 
                    roughness={0.1} 
                />
            </mesh>
            <pointLight position={[0, 1, 0]} color={GOLD_COLOR} intensity={1.5} distance={3} />
        </group>
    );
  }

  return (
    <group position={[data.x, 0, data.z]}>
        <mesh position={[0, 0.75, 0]}>
        {data.type === 'box' ? (
            <boxGeometry args={[1.5, 1.5, 1.5]} />
        ) : (
            <cylinderGeometry args={[0.8, 0.8, 1.5, 16]} />
        )}
        <meshStandardMaterial 
            color={data.color} 
            emissive={data.color} 
            emissiveIntensity={0.5}
            metalness={0.8}
            roughness={0.2}
        />
        </mesh>
        {/* Wireframe overlay for retro feel */}
        <mesh position={[0, 0.75, 0]}>
             {data.type === 'box' ? <boxGeometry args={[1.51, 1.51, 1.51]} /> : <cylinderGeometry args={[0.81, 0.81, 1.51, 16]} />}
             <meshBasicMaterial color="white" wireframe />
        </mesh>
    </group>
  );
};

const RetroSun = () => {
  return (
    <group position={[0, 20, -120]}>
      {/* Main Sun Body */}
      <mesh>
        <circleGeometry args={[40, 64]} />
        <meshBasicMaterial color={NEON_ORANGE} fog={false} />
      </mesh>
      
      {/* Sun Cuts (Stripes) */}
      {[...Array(6)].map((_, i) => (
          <mesh key={i} position={[0, -10 - (i * 4), 1]}>
             <planeGeometry args={[80, 2]} />
             <meshBasicMaterial color={DEEP_PURPLE} fog={false} />
          </mesh>
      ))}

      {/* Glare/Halo */}
      <pointLight position={[0, 0, 10]} intensity={1} color={NEON_PINK} distance={300} />
    </group>
  );
};

export const GameScene: React.FC<GameSceneProps> = ({ status, onGameOver, onScoreUpdate, onSpeedUpdate, onCrash, onCollectCoin }) => {
  const [carLane, setCarLane] = useState(0); 
  const [obstacles, setObstacles] = useState<ObstacleData[]>([]);
  const [scenery, setScenery] = useState<SceneryData[]>([]);
  const [explosions, setExplosions] = useState<ExplosionData[]>([]);
  const [speed, setSpeed] = useState(0);
  const [shake, setShake] = useState(0);
  const [isInvincible, setIsInvincible] = useState(false);
  
  const scoreRef = useRef(0);
  const speedRef = useRef(0);
  const frameCount = useRef(0);
  const invincibleUntil = useRef(0);

  // Controls (Keyboard + Touch)
  useEffect(() => {
    // Keyboard
    const handleKeyDown = (e: KeyboardEvent) => {
      if (status !== GameStatus.PLAYING) return;
      if (e.key === 'ArrowLeft' || e.key === 'a') {
          setCarLane((prev) => {
              if (prev > -1) playSwipeSfx();
              return Math.max(prev - 1, -1);
          });
      }
      else if (e.key === 'ArrowRight' || e.key === 'd') {
          setCarLane((prev) => {
              if (prev < 1) playSwipeSfx();
              return Math.min(prev + 1, 1);
          });
      }
    };

    // Touch Support
    let touchStartX = 0;
    
    const handleTouchStart = (e: TouchEvent) => {
        touchStartX = e.touches[0].clientX;
    };

    const handleTouchEnd = (e: TouchEvent) => {
        if (status !== GameStatus.PLAYING) return;
        
        const touchEndX = e.changedTouches[0].clientX;
        const deltaX = touchEndX - touchStartX;
        const SWIPE_THRESHOLD = 50;

        if (Math.abs(deltaX) > SWIPE_THRESHOLD) {
            // Swipe Detected
            if (deltaX > 0) {
                // Swipe Right
                setCarLane((prev) => {
                    if (prev < 1) playSwipeSfx();
                    return Math.min(prev + 1, 1);
                });
            } else {
                // Swipe Left
                setCarLane((prev) => {
                    if (prev > -1) playSwipeSfx();
                    return Math.max(prev - 1, -1);
                });
            }
        } else {
            // Tap Logic (Left half vs Right half)
            const screenWidth = window.innerWidth;
            if (touchEndX < screenWidth / 2) {
                setCarLane((prev) => {
                    if (prev > -1) playSwipeSfx();
                    return Math.max(prev - 1, -1);
                });
            } else {
                setCarLane((prev) => {
                    if (prev < 1) playSwipeSfx();
                    return Math.min(prev + 1, 1);
                });
            }
        }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('touchstart', handleTouchStart);
    window.addEventListener('touchend', handleTouchEnd);
    
    return () => {
        window.removeEventListener('keydown', handleKeyDown);
        window.removeEventListener('touchstart', handleTouchStart);
        window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [status]);

  // Reset logic
  useEffect(() => {
    if (status === GameStatus.IDLE) {
      setObstacles([]);
      setScenery([]);
      setExplosions([]);
      setSpeed(0);
      speedRef.current = 0;
      scoreRef.current = 0;
      setCarLane(0);
      setIsInvincible(false);
      invincibleUntil.current = 0;
    } else if (status === GameStatus.PLAYING) {
      setObstacles([]);
      setScenery([]);
      setExplosions([]);
      setCarLane(0);
      frameCount.current = 0;
      scoreRef.current = 0;
      setSpeed(BASE_SPEED);
      speedRef.current = BASE_SPEED;
      setIsInvincible(false);
      invincibleUntil.current = 0;
    }
  }, [status]);

  // Game Loop
  useFrame((state, delta) => {
    if (status !== GameStatus.PLAYING) {
        if (shake > 0) setShake(s => Math.max(0, s - delta * 5));
        
        // Idle animation for scenery
        if (status === GameStatus.IDLE) {
            setScenery((prev) => 
                 prev.map(s => ({ ...s, z: s.z + 5 * delta }))
                     .filter(s => s.z < 20)
            );
             // Spawn scenery in idle too for vibes
            if (Math.random() < 0.02) {
                 spawnScenery(5); // Slow spawn
            }
        }
        return;
    }

    frameCount.current++;
    
    // Check invincibility status
    if (invincibleUntil.current > Date.now()) {
        if (!isInvincible) setIsInvincible(true);
    } else {
        if (isInvincible) setIsInvincible(false);
    }

    // Increase speed
    if (speedRef.current < MAX_SPEED) {
      speedRef.current += SPEED_INCREMENT * delta * 10;
      setSpeed(speedRef.current);
      onSpeedUpdate(speedRef.current);
    }

    scoreRef.current += speedRef.current;
    onScoreUpdate(Math.floor(scoreRef.current));

    // Spawn Obstacles or Coins
    if (frameCount.current % Math.max(15, Math.floor(OBSTACLE_SPAWN_RATE / speedRef.current)) === 0) {
      const lanes = [-1, 0, 1];
      const randomLane = lanes[Math.floor(Math.random() * lanes.length)];
      
      const isCoin = Math.random() < 0.15; // 15% chance for a coin
      
      const newObstacle: ObstacleData = {
        id: Math.random().toString(36).substr(2, 9),
        x: randomLane * LANE_WIDTH,
        z: -VISIBILITY_DISTANCE,
        type: isCoin ? 'coin' : (Math.random() > 0.5 ? 'box' : 'cylinder'),
        color: isCoin ? GOLD_COLOR : (Math.random() > 0.5 ? NEON_BLUE : NEON_PINK),
      };
      setObstacles((prev) => [...prev, newObstacle]);
    }

    // Spawn Scenery (Statues/Pillars)
    if (frameCount.current % 30 === 0) {
        spawnScenery(speedRef.current);
    }

    // Move Objects
    const moveSpeed = speedRef.current * 40 * delta;
    
    // Move Explosions
    setExplosions((prev) => 
        prev.map(e => ({ ...e, z: e.z + moveSpeed }))
            .filter(e => e.z < 20)
    );

    setObstacles((prev) => {
      // Calculate positions
      let nextObstacles = prev.map((obs) => ({ ...obs, z: obs.z + moveSpeed }));
      
      const carX = carLane * LANE_WIDTH;
      const collidedIds: string[] = [];

      // Check Collisions
      for (const obs of nextObstacles) {
         if (Math.abs(obs.z) < 1.5 && Math.abs(obs.x - carX) < 1.0) {
             if (obs.type === 'coin') {
                 // Collect Coin
                 collidedIds.push(obs.id);
                 invincibleUntil.current = Date.now() + INVINCIBILITY_DURATION;
                 playCoinSfx();
                 onCollectCoin();
             } else {
                 // Hit Obstacle
                 if (isInvincible) {
                     // Destroy obstacle (no crash)
                     collidedIds.push(obs.id);
                     setShake(0.3);
                     playInvincibilityHitSfx();
                     // Trigger Explosion Effect
                     setExplosions(exps => [...exps, {
                        id: Math.random().toString(),
                        x: obs.x,
                        z: obs.z,
                        color: obs.color
                     }]);
                 } else {
                     // Crash
                     playCrashSfx();
                     onCrash();
                     setShake(0.5);
                 }
             }
         }
      }

      // Filter out collided objects and far away objects
      nextObstacles = nextObstacles.filter((obs) => 
          !collidedIds.includes(obs.id) && obs.z < 10
      );

      return nextObstacles;
    });

    setScenery((prev) => 
        prev.map(s => ({ ...s, z: s.z + moveSpeed }))
            .filter(s => s.z < 20)
    );
    
    if (shake > 0) setShake(s => Math.max(0, s - delta * 2));
  });

  const spawnScenery = (currentSpeed: number) => {
        const side = Math.random() > 0.5 ? 1 : -1;
        const xPos = side * (Math.random() * 10 + 15); // Randomly 15 to 25 units away from center
        const newScenery: SceneryData = {
            id: Math.random().toString(36).substr(2, 9),
            x: xPos,
            z: -VISIBILITY_DISTANCE,
            type: Math.random() > 0.6 ? 'statue' : 'pillar',
            scale: Math.random() * 1.5 + 1.5, // Large scale
            rotationY: Math.random() > 0.5 ? -Math.PI / 4 : Math.PI / 4 // Angled towards track slightly
        };
        setScenery(prev => [...prev, newScenery]);
  };

  // Car Movement Interpolation
  const targetX = carLane * LANE_WIDTH;
  const currentCarX = useRef(0);
  
  useFrame((state, delta) => {
      currentCarX.current = THREE.MathUtils.lerp(currentCarX.current, targetX, delta * 10);
      
      const camX = currentCarX.current * 0.2;
      state.camera.position.x = THREE.MathUtils.lerp(state.camera.position.x, camX, delta * 2);
      
      if (shake > 0) {
          state.camera.position.x += (Math.random() - 0.5) * shake;
          state.camera.position.y = 4 + (Math.random() - 0.5) * shake;
      } else {
         state.camera.position.y = THREE.MathUtils.lerp(state.camera.position.y, 4, delta * 2);
      }
      state.camera.lookAt(0, 1, -15);
  });

  return (
    <>
      <color attach="background" args={[DEEP_PURPLE]} />
      <PerspectiveCamera makeDefault position={[0, 4, 8]} fov={70} />
      
      {/* Vaporwave Lighting */}
      <ambientLight intensity={0.5} color={DEEP_PURPLE} />
      <directionalLight position={[-10, 20, 5]} intensity={1.5} color={NEON_BLUE} />
      <pointLight position={[10, 2, -10]} intensity={2} color={NEON_PINK} distance={40} />
      <hemisphereLight args={[NEON_PINK, DEEP_PURPLE, 0.8]} />

      {/* Background Elements */}
      <Stars radius={150} depth={50} count={3000} factor={6} saturation={0} fade speed={0.2} />
      <RetroSun />

      <Floor speed={status === GameStatus.PLAYING ? speed : (status === GameStatus.IDLE ? 0.2 : 0)} />

      <Car 
        position={[currentCarX.current, 0, 0]} 
        rotation={[0, 0, (targetX - currentCarX.current) * -0.1]} 
        isCrashed={status === GameStatus.GAME_OVER}
        isInvincible={isInvincible}
      />

      {obstacles.map((obs) => (
        <MovingObstacle key={obs.id} data={obs} />
      ))}
      
      {explosions.map((exp) => (
          <ObstacleExplosion key={exp.id} position={[exp.x, 0, exp.z]} color={exp.color} />
      ))}

      {scenery.map((s) => (
          s.type === 'statue' ? 
            <RomanBust key={s.id} position={[s.x, 0, s.z]} scale={s.scale} rotationY={s.x > 0 ? -0.5 : 0.5} /> :
            <GreekPillar key={s.id} position={[s.x, 0, s.z]} scale={s.scale} rotationY={0} />
      ))}
      
      {/* Thick Vaporwave Fog */}
      <fog attach="fog" args={[DEEP_PURPLE, 15, VISIBILITY_DISTANCE]} />
    </>
  );
};
