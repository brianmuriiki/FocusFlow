import { useWindowDimensions } from 'react-native';
import { StyleSheet, Text, View } from 'react-native';
import { ExerciseCategory } from '@/src/features/fitness/exerciseCatalog';

type Point = { x: number; y: number };
type Segment = [Point, Point];
type ExercisePose = { head: Point; segments: Segment[]; equipment?: Segment[]; floor?: number };

const pose = (
  head: Point,
  shoulders: [Point, Point],
  elbows: [Point, Point],
  wrists: [Point, Point],
  hip: Point,
  knees: [Point, Point],
  ankles: [Point, Point],
  equipment: Segment[] = [],
  floor = 164
): ExercisePose => ({
  head,
  equipment,
  floor,
  segments: [
    [{ x: head.x, y: head.y + 11 }, { x: (shoulders[0].x + shoulders[1].x) / 2, y: (shoulders[0].y + shoulders[1].y) / 2 }],
    shoulders,
    [shoulders[0], elbows[0]], [elbows[0], wrists[0]],
    [shoulders[1], elbows[1]], [elbows[1], wrists[1]],
    [{ x: (shoulders[0].x + shoulders[1].x) / 2, y: (shoulders[0].y + shoulders[1].y) / 2 }, hip],
    [hip, knees[0]], [knees[0], ankles[0]],
    [hip, knees[1]], [knees[1], ankles[1]],
  ],
});

const equipment = {
  bar: [[{ x: 92, y: 44 }, { x: 228, y: 44 }]] as Segment[],
  bench: [[{ x: 76, y: 124 }, { x: 246, y: 124 }], [{ x: 91, y: 124 }, { x: 91, y: 157 }], [{ x: 231, y: 124 }, { x: 231, y: 157 }]] as Segment[],
  cable: [[{ x: 284, y: 40 }, { x: 284, y: 115 }], [{ x: 284, y: 40 }, { x: 235, y: 40 }]] as Segment[],
};

const figures: Record<string, ExercisePose> = {
  'cat-push-up': pose({ x: 78, y: 86 }, [{ x: 94, y: 98 }, { x: 107, y: 96 }], [{ x: 122, y: 102 }, { x: 136, y: 97 }], [{ x: 142, y: 119 }, { x: 159, y: 109 }], { x: 183, y: 105 }, [{ x: 223, y: 113 }, { x: 229, y: 119 }], [{ x: 260, y: 124 }, { x: 270, y: 131 }], [], 151),
  'cat-bench-press': pose({ x: 111, y: 72 }, [{ x: 130, y: 91 }, { x: 151, y: 91 }], [{ x: 137, y: 65 }, { x: 146, y: 65 }], [{ x: 133, y: 45 }, { x: 150, y: 45 }], { x: 198, y: 104 }, [{ x: 222, y: 124 }, { x: 235, y: 124 }], [{ x: 242, y: 157 }, { x: 261, y: 157 }], [...equipment.bench, ...equipment.bar]),
  'cat-db-incline-press': pose({ x: 115, y: 65 }, [{ x: 131, y: 83 }, { x: 148, y: 78 }], [{ x: 119, y: 65 }, { x: 155, y: 58 }], [{ x: 111, y: 43 }, { x: 169, y: 37 }], { x: 194, y: 106 }, [{ x: 220, y: 125 }, { x: 232, y: 121 }], [{ x: 248, y: 151 }, { x: 267, y: 145 }], [[{ x: 91, y: 131 }, { x: 221, y: 87 }], [{ x: 100, y: 128 }, { x: 110, y: 155 }], [{ x: 213, y: 88 }, { x: 223, y: 115 }]]),
  'cat-pull-up': pose({ x: 160, y: 59 }, [{ x: 143, y: 77 }, { x: 177, y: 77 }], [{ x: 126, y: 57 }, { x: 194, y: 57 }], [{ x: 117, y: 34 }, { x: 203, y: 34 }], { x: 160, y: 116 }, [{ x: 147, y: 137 }, { x: 173, y: 137 }], [{ x: 144, y: 158 }, { x: 176, y: 158 }], equipment.bar, 170),
  'cat-db-row': pose({ x: 119, y: 63 }, [{ x: 130, y: 80 }, { x: 150, y: 82 }], [{ x: 107, y: 104 }, { x: 168, y: 100 }], [{ x: 88, y: 127 }, { x: 181, y: 82 }], { x: 191, y: 106 }, [{ x: 218, y: 126 }, { x: 230, y: 127 }], [{ x: 244, y: 155 }, { x: 260, y: 155 }], equipment.bench),
  'cat-lat-pulldown': pose({ x: 159, y: 65 }, [{ x: 140, y: 83 }, { x: 178, y: 83 }], [{ x: 124, y: 65 }, { x: 194, y: 65 }], [{ x: 114, y: 48 }, { x: 204, y: 48 }], { x: 159, y: 119 }, [{ x: 143, y: 138 }, { x: 176, y: 138 }], [{ x: 126, y: 140 }, { x: 193, y: 140 }], [...equipment.cable, [{ x: 104, y: 48 }, { x: 216, y: 48 }], [{ x: 123, y: 137 }, { x: 196, y: 137 }]]),
  'cat-overhead-press': pose({ x: 160, y: 39 }, [{ x: 142, y: 61 }, { x: 178, y: 61 }], [{ x: 138, y: 40 }, { x: 182, y: 40 }], [{ x: 135, y: 20 }, { x: 185, y: 20 }], { x: 160, y: 109 }, [{ x: 147, y: 137 }, { x: 173, y: 137 }], [{ x: 143, y: 163 }, { x: 177, y: 163 }]),
  'cat-lateral-raise': pose({ x: 160, y: 34 }, [{ x: 142, y: 58 }, { x: 178, y: 58 }], [{ x: 118, y: 45 }, { x: 202, y: 45 }], [{ x: 96, y: 29 }, { x: 224, y: 29 }], { x: 160, y: 108 }, [{ x: 147, y: 137 }, { x: 173, y: 137 }], [{ x: 143, y: 163 }, { x: 177, y: 163 }]),
  'cat-face-pull': pose({ x: 160, y: 34 }, [{ x: 142, y: 58 }, { x: 178, y: 58 }], [{ x: 124, y: 47 }, { x: 196, y: 47 }], [{ x: 152, y: 43 }, { x: 168, y: 43 }], { x: 160, y: 108 }, [{ x: 147, y: 137 }, { x: 173, y: 137 }], [{ x: 143, y: 163 }, { x: 177, y: 163 }], equipment.cable),
  'cat-bicep-curl': pose({ x: 160, y: 34 }, [{ x: 142, y: 58 }, { x: 178, y: 58 }], [{ x: 138, y: 81 }, { x: 182, y: 81 }], [{ x: 130, y: 61 }, { x: 190, y: 61 }], { x: 160, y: 108 }, [{ x: 147, y: 137 }, { x: 173, y: 137 }], [{ x: 143, y: 163 }, { x: 177, y: 163 }]),
  'cat-tricep-dip': pose({ x: 126, y: 62 }, [{ x: 137, y: 81 }, { x: 156, y: 78 }], [{ x: 138, y: 98 }, { x: 173, y: 91 }], [{ x: 176, y: 118 }, { x: 201, y: 121 }], { x: 192, y: 118 }, [{ x: 224, y: 129 }, { x: 239, y: 133 }], [{ x: 251, y: 143 }, { x: 271, y: 148 }], equipment.bench),
  'cat-hammer-curl': pose({ x: 160, y: 34 }, [{ x: 142, y: 58 }, { x: 178, y: 58 }], [{ x: 139, y: 80 }, { x: 181, y: 80 }], [{ x: 139, y: 59 }, { x: 181, y: 59 }], { x: 160, y: 108 }, [{ x: 147, y: 137 }, { x: 173, y: 137 }], [{ x: 143, y: 163 }, { x: 177, y: 163 }]),
  'cat-goblet-squat': pose({ x: 160, y: 33 }, [{ x: 142, y: 57 }, { x: 178, y: 57 }], [{ x: 147, y: 79 }, { x: 173, y: 79 }], [{ x: 151, y: 79 }, { x: 169, y: 79 }], { x: 160, y: 93 }, [{ x: 128, y: 117 }, { x: 192, y: 117 }], [{ x: 119, y: 151 }, { x: 201, y: 151 }]),
  'cat-rdl': pose({ x: 170, y: 43 }, [{ x: 151, y: 60 }, { x: 170, y: 63 }], [{ x: 164, y: 83 }, { x: 182, y: 83 }], [{ x: 179, y: 106 }, { x: 198, y: 106 }], { x: 211, y: 93 }, [{ x: 213, y: 125 }, { x: 228, y: 125 }], [{ x: 205, y: 158 }, { x: 237, y: 158 }]),
  'cat-reverse-lunge': pose({ x: 160, y: 34 }, [{ x: 142, y: 58 }, { x: 178, y: 58 }], [{ x: 138, y: 84 }, { x: 182, y: 84 }], [{ x: 136, y: 106 }, { x: 184, y: 106 }], { x: 160, y: 105 }, [{ x: 135, y: 137 }, { x: 200, y: 126 }], [{ x: 120, y: 158 }, { x: 238, y: 158 }]),
  'cat-calf-raise': pose({ x: 160, y: 34 }, [{ x: 142, y: 58 }, { x: 178, y: 58 }], [{ x: 138, y: 83 }, { x: 182, y: 83 }], [{ x: 136, y: 105 }, { x: 184, y: 105 }], { x: 160, y: 108 }, [{ x: 147, y: 137 }, { x: 173, y: 137 }], [{ x: 143, y: 157 }, { x: 177, y: 157 }], [[{ x: 124, y: 164 }, { x: 196, y: 164 }]], 170),
  'cat-plank': pose({ x: 78, y: 82 }, [{ x: 94, y: 98 }, { x: 107, y: 96 }], [{ x: 115, y: 113 }, { x: 136, y: 101 }], [{ x: 142, y: 124 }, { x: 158, y: 110 }], { x: 183, y: 105 }, [{ x: 223, y: 113 }, { x: 229, y: 119 }], [{ x: 260, y: 124 }, { x: 270, y: 131 }], [], 151),
  'cat-dead-bug': pose({ x: 119, y: 117 }, [{ x: 138, y: 120 }, { x: 153, y: 122 }], [{ x: 129, y: 94 }, { x: 173, y: 141 }], [{ x: 110, y: 77 }, { x: 192, y: 157 }], { x: 199, y: 132 }, [{ x: 214, y: 108 }, { x: 236, y: 139 }], [{ x: 230, y: 78 }, { x: 262, y: 156 }], [], 165),
  'cat-side-plank': pose({ x: 80, y: 78 }, [{ x: 98, y: 92 }, { x: 111, y: 90 }], [{ x: 118, y: 104 }, { x: 132, y: 94 }], [{ x: 145, y: 124 }, { x: 155, y: 108 }], { x: 178, y: 103 }, [{ x: 221, y: 109 }, { x: 231, y: 119 }], [{ x: 257, y: 118 }, { x: 270, y: 128 }], [], 147),
  'cat-brisk-walk': pose({ x: 160, y: 35 }, [{ x: 142, y: 59 }, { x: 178, y: 59 }], [{ x: 125, y: 81 }, { x: 193, y: 72 }], [{ x: 131, y: 104 }, { x: 205, y: 47 }], { x: 160, y: 108 }, [{ x: 135, y: 136 }, { x: 187, y: 132 }], [{ x: 119, y: 159 }, { x: 209, y: 153 }]),
  'cat-easy-run': pose({ x: 151, y: 39 }, [{ x: 137, y: 60 }, { x: 164, y: 60 }], [{ x: 119, y: 75 }, { x: 182, y: 78 }], [{ x: 140, y: 94 }, { x: 205, y: 57 }], { x: 164, y: 103 }, [{ x: 137, y: 128 }, { x: 195, y: 123 }], [{ x: 109, y: 147 }, { x: 236, y: 145 }]),
  'cat-cycling': pose({ x: 153, y: 45 }, [{ x: 142, y: 65 }, { x: 162, y: 66 }], [{ x: 127, y: 79 }, { x: 181, y: 78 }], [{ x: 117, y: 67 }, { x: 196, y: 68 }], { x: 170, y: 101 }, [{ x: 152, y: 126 }, { x: 205, y: 122 }], [{ x: 121, y: 151 }, { x: 222, y: 151 }], [[{ x: 100, y: 133 }, { x: 133, y: 100 }], [{ x: 133, y: 100 }, { x: 171, y: 131 }], [{ x: 171, y: 131 }, { x: 100, y: 133 }], [{ x: 133, y: 100 }, { x: 186, y: 91 }], [{ x: 186, y: 91 }, { x: 171, y: 131 }], [{ x: 189, y: 90 }, { x: 208, y: 90 }]]),
  'cat-kb-swing': pose({ x: 137, y: 42 }, [{ x: 147, y: 60 }, { x: 164, y: 62 }], [{ x: 158, y: 83 }, { x: 178, y: 82 }], [{ x: 177, y: 104 }, { x: 197, y: 105 }], { x: 201, y: 93 }, [{ x: 203, y: 125 }, { x: 218, y: 125 }], [{ x: 190, y: 158 }, { x: 229, y: 158 }], [[{ x: 204, y: 106 }, { x: 226, y: 118 }], [{ x: 226, y: 118 }, { x: 216, y: 136 }], [{ x: 216, y: 136 }, { x: 195, y: 127 }]]),
  'cat-burpee': pose({ x: 171, y: 100 }, [{ x: 152, y: 105 }, { x: 167, y: 103 }], [{ x: 137, y: 122 }, { x: 191, y: 116 }], [{ x: 122, y: 145 }, { x: 208, y: 138 }], { x: 193, y: 105 }, [{ x: 220, y: 124 }, { x: 226, y: 125 }], [{ x: 250, y: 145 }, { x: 263, y: 151 }]),
};

export function ExerciseIllustration({ exerciseId, category, compact = false }: { exerciseId: string; category: ExerciseCategory | string; compact?: boolean }) {
  const viewport = useWindowDimensions().width;
  const canvasWidth = compact ? 80 : Math.min(420, Math.max(230, viewport - 72));
  const scale = canvasWidth / 320;
  const chosen = figures[exerciseId] ?? categoryFallback(category);

  return (
    <View style={[styles.frame, compact && styles.frameCompact]} accessibilityLabel={`${exerciseId.replace(/^cat-/, '').replaceAll('-', ' ')} exercise illustration`}>
      <View style={[styles.canvas, { width: canvasWidth, height: 180 * scale }]}>
        <View style={[styles.floor, { top: chosen.floor! * scale, width: 278 * scale, left: 21 * scale }]} />
        {chosen.equipment?.map((line, index) => <Stroke key={`equipment-${index}`} a={line[0]} b={line[1]} scale={scale} color="#7FA38B" thickness={5} />)}
        {chosen.segments.map((line, index) => <Stroke key={`body-${index}`} a={line[0]} b={line[1]} scale={scale} color="#9DE8B7" thickness={8} />)}
        <View style={[styles.head, { width: 22 * scale, height: 22 * scale, borderRadius: 11 * scale, left: (chosen.head.x - 11) * scale, top: (chosen.head.y - 11) * scale }]} />
        <View style={[styles.motion, { right: 12 * scale, top: 16 * scale, transform: [{ scale }]}]}><Text style={styles.motionText}>FORM</Text></View>
      </View>
    </View>
  );
}

function Stroke({ a, b, scale, color, thickness }: { a: Point; b: Point; scale: number; color: string; thickness: number }) {
  const dx = (b.x - a.x) * scale;
  const dy = (b.y - a.y) * scale;
  const length = Math.sqrt(dx * dx + dy * dy);
  const angle = `${Math.atan2(dy, dx) * 180 / Math.PI}deg`;
  return <View style={{ position: 'absolute', left: (a.x + b.x) * scale / 2 - length / 2, top: (a.y + b.y) * scale / 2 - thickness * scale / 2, width: length, height: thickness * scale, borderRadius: thickness * scale / 2, backgroundColor: color, transform: [{ rotate: angle }] }} />;
}

function categoryFallback(category: string): ExercisePose {
  if (category === 'Legs') return figures['cat-goblet-squat'];
  if (category === 'Back') return figures['cat-db-row'];
  if (category === 'Chest') return figures['cat-push-up'];
  if (category === 'Core') return figures['cat-plank'];
  if (category === 'Cardio') return figures['cat-brisk-walk'];
  if (category === 'Arms') return figures['cat-bicep-curl'];
  if (category === 'Shoulders') return figures['cat-overhead-press'];
  return figures['cat-burpee'];
}

const styles = StyleSheet.create({
  frame: { width: '100%', minHeight: 150, paddingVertical: 10, borderRadius: 15, overflow: 'hidden', backgroundColor: '#14241B', borderWidth: 1, borderColor: '#263B2D', alignItems: 'center', justifyContent: 'center' },
  frameCompact: { width: 92, minHeight: 74, height: 74, flexShrink: 0, borderRadius: 12 },
  canvas: { position: 'relative' },
  floor: { position: 'absolute', height: 1, backgroundColor: '#385343' },
  head: { position: 'absolute', backgroundColor: '#D8F2DE', borderWidth: 3, borderColor: '#9DE8B7' },
  motion: { position: 'absolute', borderRadius: 99, paddingHorizontal: 7, paddingVertical: 3, backgroundColor: '#20382A' },
  motionText: { color: '#9DE8B7', fontSize: 8, fontWeight: '800', letterSpacing: 0.8 },
});
