import { StyleSheet, View } from 'react-native';
import { Colors } from '../theme/colors';

/**
 * Minimal geometric UI icons built with pure React Native primitives
 * to avoid generic library look and decorative emojis across screens.
 */
export function AppIcon({ name, size = 20, color = Colors.textPrimary }) {
  const stroke = Math.max(1.75, Math.round((size / 12) * 10) / 10);

  if (name === 'home') {
    return (
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={[styles.box, { width: size, height: size }]}
      >
        <View
          style={{
            width: size * 0.68,
            height: size * 0.48,
            borderWidth: stroke,
            borderColor: color,
            borderTopLeftRadius: size * 0.28,
            borderTopRightRadius: size * 0.28,
            borderRadius: 2,
          }}
        />
        <View
          style={{
            position: 'absolute',
            bottom: size * 0.16,
            width: size * 0.24,
            height: size * 0.26,
            backgroundColor: color,
            borderTopLeftRadius: 2,
            borderTopRightRadius: 2,
          }}
        />
      </View>
    );
  }

  if (name === 'scan' || name === 'camera') {
    return (
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={[styles.box, { width: size, height: size }]}
      >
        <View
          style={{
            width: size * 0.78,
            height: size * 0.72,
            borderWidth: stroke,
            borderColor: color,
            borderRadius: 4,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {name === 'scan' ? (
            <View style={{ width: size * 0.56, height: stroke, backgroundColor: color, borderRadius: 1 }} />
          ) : (
            <View
              style={{
                width: size * 0.3,
                height: size * 0.3,
                borderRadius: size * 0.15,
                borderWidth: stroke,
                borderColor: color,
              }}
            />
          )}
        </View>
      </View>
    );
  }

  if (name === 'map') {
    return (
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={[styles.box, { width: size, height: size }]}
      >
        <View
          style={{
            width: size * 0.56,
            height: size * 0.56,
            borderRadius: size * 0.28,
            borderWidth: stroke,
            borderColor: color,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: size * 0.12,
          }}
        >
          <View style={{ width: size * 0.18, height: size * 0.18, borderRadius: size * 0.09, backgroundColor: color }} />
        </View>
        <View style={{ position: 'absolute', bottom: size * 0.08, width: stroke, height: size * 0.24, backgroundColor: color }} />
      </View>
    );
  }

  if (name === 'community') {
    return (
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={[styles.box, { width: size, height: size }]}
      >
        <View
          style={{
            width: size * 0.34,
            height: size * 0.34,
            borderRadius: size * 0.17,
            borderWidth: stroke,
            borderColor: color,
            marginBottom: 2,
          }}
        />
        <View
          style={{
            width: size * 0.72,
            height: size * 0.3,
            borderWidth: stroke,
            borderBottomWidth: 0,
            borderColor: color,
            borderTopLeftRadius: size * 0.36,
            borderTopRightRadius: size * 0.36,
          }}
        />
      </View>
    );
  }

  if (name === 'reward') {
    return (
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={[styles.box, { width: size, height: size }]}
      >
        <View
          style={{
            width: size * 0.76,
            height: size * 0.62,
            borderWidth: stroke,
            borderColor: color,
            borderRadius: 4,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <View style={{ width: size * 0.72, height: stroke, backgroundColor: color }} />
          <View style={{ position: 'absolute', width: stroke, height: size * 0.58, backgroundColor: color }} />
        </View>
      </View>
    );
  }

  if (name === 'analytics') {
    return (
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={[
          styles.box,
          {
            width: size,
            height: size,
            flexDirection: 'row',
            alignItems: 'flex-end',
            gap: Math.max(2, Math.round(size * 0.12)),
            paddingBottom: size * 0.14,
          },
        ]}
      >
        <View style={{ width: stroke * 1.4, height: size * 0.34, backgroundColor: color, borderRadius: 1 }} />
        <View style={{ width: stroke * 1.4, height: size * 0.68, backgroundColor: color, borderRadius: 1 }} />
        <View style={{ width: stroke * 1.4, height: size * 0.5, backgroundColor: color, borderRadius: 1 }} />
      </View>
    );
  }

  if (name === 'gallery') {
    return (
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={[styles.box, { width: size, height: size }]}
      >
        <View
          style={{
            width: size * 0.78,
            height: size * 0.68,
            borderWidth: stroke,
            borderColor: color,
            borderRadius: 3,
            justifyContent: 'flex-end',
            padding: 2,
          }}
        >
          <View style={{ width: '100%', height: size * 0.22, backgroundColor: color, borderRadius: 1 }} />
        </View>
      </View>
    );
  }

  if (name === 'edit') {
    return (
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={[styles.box, { width: size, height: size }]}
      >
        <View
          style={{
            width: size * 0.22,
            height: size * 0.72,
            borderWidth: stroke,
            borderColor: color,
            borderRadius: 2,
            transform: [{ rotate: '35deg' }],
          }}
        />
      </View>
    );
  }

  if (name === 'flash') {
    return (
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={[styles.box, { width: size, height: size }]}
      >
        <View
          style={{
            width: size * 0.44,
            height: size * 0.44,
            borderRadius: size * 0.22,
            borderWidth: stroke,
            borderColor: color,
          }}
        />
        <View style={{ width: size * 0.26, height: stroke, backgroundColor: color, marginTop: 2 }} />
      </View>
    );
  }

  if (name === 'eye') {
    return (
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={[styles.box, { width: size, height: size }]}
      >
        <View
          style={{
            width: size * 0.88,
            height: size * 0.54,
            borderRadius: size * 0.28,
            borderWidth: stroke,
            borderColor: color,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <View
            style={{
              width: size * 0.26,
              height: size * 0.26,
              borderRadius: size * 0.13,
              backgroundColor: color,
            }}
          />
        </View>
      </View>
    );
  }

  if (name === 'eye-off') {
    return (
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={[styles.box, { width: size, height: size }]}
      >
        <View
          style={{
            width: size * 0.88,
            height: size * 0.54,
            borderRadius: size * 0.28,
            borderWidth: stroke,
            borderColor: color,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <View
            style={{
              width: size * 0.24,
              height: size * 0.24,
              borderRadius: size * 0.12,
              backgroundColor: color,
            }}
          />
        </View>
        <View
          style={{
            position: 'absolute',
            width: size * 0.92,
            height: stroke * 2.1,
            backgroundColor: Colors.surface,
            borderRadius: stroke,
            transform: [{ rotate: '-36deg' }],
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <View
            style={{
              width: '100%',
              height: stroke,
              backgroundColor: color,
              borderRadius: stroke,
            }}
          />
        </View>
      </View>
    );
  }

  if (name === 'mail') {
    return (
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={[styles.box, { width: size, height: size }]}
      >
        <View
          style={{
            width: size * 0.84,
            height: size * 0.62,
            borderWidth: stroke,
            borderColor: color,
            borderRadius: 3,
            overflow: 'hidden',
            alignItems: 'center',
          }}
        >
          <View
            style={{
              width: size * 0.58,
              height: size * 0.58,
              borderRightWidth: stroke,
              borderBottomWidth: stroke,
              borderColor: color,
              transform: [{ translateY: -size * 0.34 }, { rotate: '45deg' }],
            }}
          />
        </View>
      </View>
    );
  }

  if (name === 'lock') {
    return (
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={[styles.box, { width: size, height: size }]}
      >
        <View
          style={{
            width: size * 0.44,
            height: size * 0.3,
            borderWidth: stroke,
            borderBottomWidth: 0,
            borderColor: color,
            borderTopLeftRadius: size * 0.22,
            borderTopRightRadius: size * 0.22,
          }}
        />
        <View
          style={{
            width: size * 0.68,
            height: size * 0.46,
            borderWidth: stroke,
            borderColor: color,
            borderRadius: 3,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <View
            style={{
              width: stroke * 1.15,
              height: size * 0.16,
              borderRadius: stroke,
              backgroundColor: color,
            }}
          />
        </View>
      </View>
    );
  }

  if (name === 'phone') {
    return (
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={[styles.box, { width: size, height: size }]}
      >
        <View
          style={{
            width: size * 0.54,
            height: size * 0.82,
            borderWidth: stroke,
            borderColor: color,
            borderRadius: 4,
            alignItems: 'center',
            justifyContent: 'flex-end',
            paddingBottom: size * 0.09,
          }}
        >
          <View
            style={{
              width: size * 0.16,
              height: stroke,
              borderRadius: stroke,
              backgroundColor: color,
            }}
          />
        </View>
      </View>
    );
  }

  if (name === 'sliders') {
    return (
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={[styles.box, { width: size, height: size, gap: Math.max(3, size * 0.16) }]}
      >
        <View style={{ width: size * 0.8, height: stroke, backgroundColor: color, justifyContent: 'center' }}>
          <View
            style={{
              width: size * 0.22,
              height: size * 0.22,
              borderRadius: size * 0.11,
              backgroundColor: Colors.surface,
              borderWidth: stroke,
              borderColor: color,
              marginLeft: size * 0.14,
            }}
          />
        </View>
        <View style={{ width: size * 0.8, height: stroke, backgroundColor: color, justifyContent: 'center' }}>
          <View
            style={{
              width: size * 0.22,
              height: size * 0.22,
              borderRadius: size * 0.11,
              backgroundColor: Colors.surface,
              borderWidth: stroke,
              borderColor: color,
              marginLeft: size * 0.44,
            }}
          />
        </View>
      </View>
    );
  }

  if (name === 'logout') {
    return (
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={[styles.box, { width: size, height: size, flexDirection: 'row', alignItems: 'center' }]}
      >
        <View
          style={{
            width: size * 0.42,
            height: size * 0.72,
            borderWidth: stroke,
            borderRightWidth: 0,
            borderColor: color,
            borderTopLeftRadius: 3,
            borderBottomLeftRadius: 3,
          }}
        />
        <View
          style={{
            width: size * 0.34,
            height: stroke,
            backgroundColor: color,
            marginLeft: -size * 0.12,
          }}
        />
      </View>
    );
  }

  if (name === 'arrow-left') {
    return (
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={[styles.box, { width: size, height: size, flexDirection: 'row', alignItems: 'center' }]}
      >
        <View
          style={{
            width: size * 0.34,
            height: size * 0.34,
            borderLeftWidth: stroke,
            borderBottomWidth: stroke,
            borderColor: color,
            transform: [{ rotate: '45deg' }, { translateX: size * 0.08 }],
          }}
        />
        <View
          style={{
            width: size * 0.46,
            height: stroke,
            backgroundColor: color,
            marginLeft: -size * 0.2,
          }}
        />
      </View>
    );
  }

  if (name === 'voucher') {
    return (
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={[styles.box, { width: size, height: size }]}
      >
        <View
          style={{
            width: size * 0.84,
            height: size * 0.58,
            borderWidth: stroke,
            borderColor: color,
            borderRadius: 3,
            flexDirection: 'row',
            alignItems: 'center',
          }}
        >
          <View
            style={{
              width: stroke,
              height: size * 0.34,
              backgroundColor: color,
              marginLeft: size * 0.22,
              borderRadius: 1,
            }}
          />
          <View
            style={{
              width: size * 0.28,
              height: stroke,
              backgroundColor: color,
              marginLeft: size * 0.1,
              borderRadius: 1,
            }}
          />
        </View>
      </View>
    );
  }

  if (name === 'search') {
    return (
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={[styles.box, { width: size, height: size }]}
      >
        <View
          style={{
            width: size * 0.52,
            height: size * 0.52,
            borderRadius: size * 0.26,
            borderWidth: stroke,
            borderColor: color,
            transform: [{ translateX: -size * 0.08 }, { translateY: -size * 0.08 }],
          }}
        />
        <View
          style={{
            position: 'absolute',
            bottom: size * 0.17,
            right: size * 0.14,
            width: size * 0.28,
            height: stroke,
            backgroundColor: color,
            borderRadius: stroke,
            transform: [{ rotate: '45deg' }],
          }}
        />
      </View>
    );
  }

  if (name === 'copy') {
    return (
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={[styles.box, { width: size, height: size }]}
      >
        <View
          style={{
            position: 'absolute',
            top: size * 0.13,
            left: size * 0.15,
            width: size * 0.46,
            height: size * 0.52,
            borderTopWidth: stroke,
            borderLeftWidth: stroke,
            borderColor: color,
            borderTopLeftRadius: 3,
          }}
        />
        <View
          style={{
            position: 'absolute',
            bottom: size * 0.13,
            right: size * 0.15,
            width: size * 0.52,
            height: size * 0.56,
            borderWidth: stroke,
            borderColor: color,
            borderRadius: 3,
          }}
        />
      </View>
    );
  }

  if (name === 'check') {
    return (
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={[styles.box, { width: size, height: size }]}
      >
        <View
          style={{
            width: size * 0.56,
            height: size * 0.3,
            borderLeftWidth: stroke * 1.15,
            borderBottomWidth: stroke * 1.15,
            borderColor: color,
            transform: [{ rotate: '-45deg' }, { translateY: -size * 0.06 }],
          }}
        />
      </View>
    );
  }

  if (name === 'share') {
    return (
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={[styles.box, { width: size, height: size }]}
      >
        <View
          style={{
            width: size * 0.28,
            height: size * 0.28,
            borderTopWidth: stroke,
            borderRightWidth: stroke,
            borderColor: color,
            transform: [{ translateY: -size * 0.12 }, { rotate: '-45deg' }],
          }}
        />
        <View
          style={{
            position: 'absolute',
            top: size * 0.2,
            width: stroke,
            height: size * 0.42,
            backgroundColor: color,
          }}
        />
        <View
          style={{
            position: 'absolute',
            bottom: size * 0.14,
            width: size * 0.68,
            height: size * 0.28,
            borderLeftWidth: stroke,
            borderRightWidth: stroke,
            borderBottomWidth: stroke,
            borderColor: color,
            borderBottomLeftRadius: 3,
            borderBottomRightRadius: 3,
          }}
        />
      </View>
    );
  }

  if (name === 'recycle') {
    return (
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={[styles.box, { width: size, height: size }]}
      >
        <View
          style={{
            position: 'absolute',
            top: size * 0.14,
            width: size * 0.44,
            height: stroke,
            borderRadius: stroke,
            backgroundColor: color,
            transform: [{ rotate: '60deg' }, { translateX: size * 0.18 }],
          }}
        />
        <View
          style={{
            position: 'absolute',
            top: size * 0.14,
            width: size * 0.44,
            height: stroke,
            borderRadius: stroke,
            backgroundColor: color,
            transform: [{ rotate: '-60deg' }, { translateX: -size * 0.18 }],
          }}
        />
        <View
          style={{
            position: 'absolute',
            bottom: size * 0.18,
            width: size * 0.68,
            height: stroke,
            borderRadius: stroke,
            backgroundColor: color,
          }}
        />
      </View>
    );
  }

  // Fallback leaf / brand mark
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[styles.box, { width: size, height: size }]}
    >
      <View
        style={{
          width: size * 0.64,
          height: size * 0.64,
          borderWidth: stroke,
          borderColor: color,
          borderTopLeftRadius: size * 0.32,
          borderBottomRightRadius: size * 0.32,
          borderTopRightRadius: 2,
          borderBottomLeftRadius: 2,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
