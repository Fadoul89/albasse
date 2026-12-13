/**
 * Wrapper for lazy-loaded screens with loading state
 */

import React, { Suspense, ComponentType } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { colors } from '../theme';

interface LazyScreenWrapperProps {
  component: ComponentType<any>;
  props?: any;
}

export const LazyScreenFallback = () => (
  <View
    style={{
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.background,
    }}
  >
    <ActivityIndicator color={colors.gold} size="large" />
  </View>
);

export const LazyScreenWrapper: React.FC<LazyScreenWrapperProps> = ({
  component: Component,
  props = {},
}) => {
  return (
    <Suspense fallback={<LazyScreenFallback />}>
      <Component {...props} />
    </Suspense>
  );
};

/**
 * HOC for wrapping lazy components
 */
export const withLazyScreen = (Component: ComponentType<any>) => {
  return (props: any) => (
    <LazyScreenWrapper component={Component} props={props} />
  );
};
