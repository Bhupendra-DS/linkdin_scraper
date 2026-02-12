import { Suspense, useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Sphere, MeshDistortMaterial, Float, Stars } from '@react-three/drei';
import { motion } from 'framer-motion';
import * as THREE from 'three';
import { useScraper } from '@/lib/useScraper';

type ProfileStatus = 'pending' | 'processing' | 'success' | 'failed';

const getStatusColor = (status: ProfileStatus) => {
  switch (status) {
    case 'pending':
      return '#64748b';
    case 'processing':
      return '#3b82f6';
    case 'success':
      return '#10b981';
    case 'failed':
      return '#ef4444';
    default:
      return '#64748b';
  }
};

interface ProfileNodeProps {
  position: [number, number, number];
  status: ProfileStatus;
  index: number;
}

const ProfileNode = ({ position, status, index }: ProfileNodeProps) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const color = getStatusColor(status);

  useFrame((state) => {
    if (meshRef.current) {
      if (status === 'processing') {
        meshRef.current.scale.setScalar(1 + Math.sin(state.clock.elapsedTime * 3 + index) * 0.2);
      }
    }
  });

  return (
    <Float speed={1} rotationIntensity={0.2} floatIntensity={0.5}>
      <mesh ref={meshRef} position={position}>
        <sphereGeometry args={[0.15, 32, 32]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={status === 'processing' ? 0.8 : 0.3}
          metalness={0.5}
          roughness={0.2}
        />
      </mesh>
    </Float>
  );
};

const CentralOrb = () => {
  const meshRef = useRef<THREE.Mesh>(null);
  const { isScraperRunning, completedCount, failedCount } = useScraper();
  
  const successRate = useMemo(() => {
    const total = completedCount + failedCount;
    return total > 0 ? completedCount / total : 0;
  }, [completedCount, failedCount]);

  useFrame((state) => {
    if (meshRef.current && isScraperRunning) {
      meshRef.current.rotation.y = state.clock.elapsedTime * 0.3;
      meshRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.2) * 0.1;
    }
  });

  const orbColor = useMemo(() => {
    if (!isScraperRunning) return '#3b82f6';
    if (successRate > 0.8) return '#10b981';
    if (successRate > 0.5) return '#f59e0b';
    return '#3b82f6';
  }, [isScraperRunning, successRate]);

  return (
    <Sphere ref={meshRef} args={[1, 64, 64]}>
      <MeshDistortMaterial
        color={orbColor}
        attach="material"
        distort={0.4}
        speed={isScraperRunning ? 3 : 1}
        roughness={0.1}
        metalness={0.8}
        emissive={orbColor}
        emissiveIntensity={0.3}
      />
    </Sphere>
  );
};

const ConnectionLines = () => {
  const { profiles, currentProgress } = useScraper();
  const linesRef = useRef<THREE.Group>(null);

  const positions = useMemo(() => {
    const count = Math.min(Math.max(profiles.length, 10), 30);
    const pts: [number, number, number][] = [];
    
    for (let i = 0; i < count; i++) {
      const phi = Math.acos(-1 + (2 * i + 1) / count);
      const theta = Math.sqrt(count * Math.PI) * phi;
      const radius = 2.5;
      
      pts.push([
        radius * Math.cos(theta) * Math.sin(phi),
        radius * Math.sin(theta) * Math.sin(phi),
        radius * Math.cos(phi),
      ]);
    }
    return pts;
  }, [profiles.length]);

  // Determine status for each node based on current progress
  const getNodeStatus = (index: number): ProfileStatus => {
    const profile = profiles[index];
    if (!profile) return 'pending';
    
    // If currently processing this profile
    if (currentProgress?.current === index + 1 && currentProgress?.status === 'processing') {
      return 'processing';
    }
    
    return profile.status;
  };

  useFrame((state) => {
    if (linesRef.current) {
      linesRef.current.rotation.y = state.clock.elapsedTime * 0.05;
    }
  });

  return (
    <group ref={linesRef}>
      {positions.map((pos, i) => (
        <ProfileNode
          key={i}
          position={pos}
          status={getNodeStatus(i)}
          index={i}
        />
      ))}
    </group>
  );
};

const Scene = () => {
  return (
    <>
      <ambientLight intensity={0.3} />
      <pointLight position={[10, 10, 10]} intensity={1} />
      <pointLight position={[-10, -10, -10]} color="#3b82f6" intensity={0.5} />
      
      <Stars radius={100} depth={50} count={1000} factor={4} fade speed={1} />
      
      <CentralOrb />
      <ConnectionLines />
      
      <OrbitControls
        enableZoom={false}
        enablePan={false}
        autoRotate
        autoRotateSpeed={0.5}
        maxPolarAngle={Math.PI / 1.5}
        minPolarAngle={Math.PI / 3}
      />
    </>
  );
};

export const ProgressVisualization = () => {
  const { profiles, isScraperRunning, completedCount, failedCount, totalCount, currentProgress } = useScraper();

  const stats = useMemo(() => {
    const total = totalCount;
    const completed = completedCount;
    const failed = failedCount;
    const processing = currentProgress?.status === 'processing' ? 1 : 0;
    const pending = total - completed - failed - processing;

    return { total, completed, failed, processing, pending };
  }, [totalCount, completedCount, failedCount, currentProgress]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="glass-card relative overflow-hidden p-6"
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-foreground">Progress Visualization</h2>
        {isScraperRunning && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center gap-2"
          >
            <div className="pulse-dot" />
            <span className="text-sm text-success">Live</span>
          </motion.div>
        )}
      </div>

      <div className="relative h-64 w-full overflow-hidden rounded-lg bg-background/50 lg:h-80">
        <Canvas camera={{ position: [0, 0, 6], fov: 45 }}>
          <Suspense fallback={null}>
            <Scene />
          </Suspense>
        </Canvas>

        {/* Stats overlay */}
        <div className="absolute bottom-4 left-4 flex gap-3">
          <div className="rounded-lg bg-background/80 px-3 py-2 backdrop-blur-sm">
            <span className="text-xs text-muted-foreground">Success</span>
            <p className="text-lg font-bold text-success">{stats.completed}</p>
          </div>
          <div className="rounded-lg bg-background/80 px-3 py-2 backdrop-blur-sm">
            <span className="text-xs text-muted-foreground">Failed</span>
            <p className="text-lg font-bold text-destructive">{stats.failed}</p>
          </div>
          <div className="rounded-lg bg-background/80 px-3 py-2 backdrop-blur-sm">
            <span className="text-xs text-muted-foreground">Pending</span>
            <p className="text-lg font-bold text-muted-foreground">{stats.pending}</p>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-4 flex flex-wrap gap-4">
        {[
          { status: 'Pending', color: 'bg-slate-500' },
          { status: 'Processing', color: 'bg-accent' },
          { status: 'Success', color: 'bg-success' },
          { status: 'Failed', color: 'bg-destructive' },
        ].map(({ status, color }) => (
          <div key={status} className="flex items-center gap-2">
            <div className={`h-3 w-3 rounded-full ${color}`} />
            <span className="text-xs text-muted-foreground">{status}</span>
          </div>
        ))}
      </div>
    </motion.div>
  );
};
