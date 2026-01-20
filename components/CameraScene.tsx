
import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { CameraParams } from '../types';

interface CameraSceneProps {
  params: CameraParams;
  onChange: (params: CameraParams) => void;
  imageUrl: string | null;
}

const CameraScene: React.FC<CameraSceneProps> = ({ params, onChange, imageUrl }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const paramsRef = useRef(params);

  // Sync ref for access inside event listeners
  useEffect(() => {
    paramsRef.current = params;
  }, [params]);

  useEffect(() => {
    if (!mountRef.current) return;

    const width = mountRef.current.clientWidth;
    const height = mountRef.current.clientHeight;

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);

    // Camera
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    camera.position.set(4, 3, 4);
    camera.lookAt(0, 0.75, 0);

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(window.devicePixelRatio);
    mountRef.current.appendChild(renderer.domElement);

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambientLight);
    const dirLight = new THREE.DirectionalLight(0xffffff, 1);
    dirLight.position.set(5, 10, 5);
    scene.add(dirLight);

    // Grid
    const grid = new THREE.GridHelper(10, 20, 0x334155, 0x1e293b);
    scene.add(grid);

    // Subject Plane (displays the image)
    const textureLoader = new THREE.TextureLoader();
    let planeMaterial = new THREE.MeshBasicMaterial({ color: 0x334155, side: THREE.DoubleSide });
    const planeGeometry = new THREE.PlaneGeometry(2, 2);
    const subjectPlane = new THREE.Mesh(planeGeometry, planeMaterial);
    subjectPlane.position.y = 1;
    scene.add(subjectPlane);

    const updateTexture = (url: string) => {
      textureLoader.load(url, (tex) => {
        const aspect = tex.image.width / tex.image.height;
        subjectPlane.scale.set(aspect > 1 ? 1 : aspect, aspect > 1 ? 1/aspect : 1, 1);
        subjectPlane.material = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
      });
    };

    if (imageUrl) updateTexture(imageUrl);

    // Camera Model (Visualization of the camera being controlled)
    const camGroup = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.5), new THREE.MeshStandardMaterial({ color: 0x6366f1 }));
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.2), new THREE.MeshStandardMaterial({ color: 0x4f46e5 }));
    lens.rotation.x = Math.PI / 2;
    lens.position.z = 0.3;
    camGroup.add(body, lens);
    scene.add(camGroup);

    // Control Rings / Handles
    const ringGeo = new THREE.TorusGeometry(3, 0.03, 16, 64);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.5 });
    const azRing = new THREE.Mesh(ringGeo, ringMat);
    azRing.rotation.x = Math.PI / 2;
    scene.add(azRing);

    const azHandle = new THREE.Mesh(new THREE.SphereGeometry(0.15), new THREE.MeshBasicMaterial({ color: 0x10b981 }));
    scene.add(azHandle);

    // Logic to update position of camera model based on params
    const updateCamPosition = () => {
      const { azimuth, elevation, distance } = paramsRef.current;
      const azRad = (azimuth * Math.PI) / 180;
      const elRad = (elevation * Math.PI) / 180;
      const baseDistance = 3 * distance;

      const x = baseDistance * Math.sin(azRad) * Math.cos(elRad);
      const y = baseDistance * Math.sin(elRad) + 1; // +1 to center on plane
      const z = baseDistance * Math.cos(azRad) * Math.cos(elRad);

      camGroup.position.set(x, y, z);
      camGroup.lookAt(0, 1, 0);

      // Handle positions
      azHandle.position.set(3 * Math.sin(azRad), 0, 3 * Math.cos(azRad));
    };

    // Raycasting for interactions
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    let isDragging = false;

    const onMouseDown = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObject(azHandle);
      if (intersects.length > 0) isDragging = true;
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const intersection = new THREE.Vector3();
      raycaster.setFromCamera(mouse, camera);
      if (raycaster.ray.intersectPlane(plane, intersection)) {
        const angle = Math.atan2(intersection.x, intersection.z) * (180 / Math.PI);
        onChange({ ...paramsRef.current, azimuth: (angle + 360) % 360 });
      }
    };

    const onMouseUp = () => isDragging = false;

    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    // Animation Loop
    const animate = () => {
      requestAnimationFrame(animate);
      updateCamPosition();
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      const w = mountRef.current?.clientWidth || width;
      const h = mountRef.current?.clientHeight || height;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('resize', handleResize);
      mountRef.current?.removeChild(renderer.domElement);
      renderer.dispose();
    };
  }, []);

  return <div ref={mountRef} className="w-full h-full rounded-xl overflow-hidden shadow-2xl border border-slate-700" />;
};

export default CameraScene;
