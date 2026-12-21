import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Keyboard, Platform, StyleSheet, View } from 'react-native';
import RNPickerSelect from '../src';

jest.mock('@react-native-picker/picker', () => {
  const React = require('react');
  const { View, Text } = require('react-native');

  // forwardRef without attaching the ref, so a ref passed through pickerProps keeps its value
  const MockPicker = React.forwardRef(
    ({ testID, onValueChange, selectedValue, children }, _ref) => (
      <View testID={testID} onValueChange={onValueChange} selectedValue={selectedValue}>
        {children}
      </View>
    )
  );

  MockPicker.Item = function PickerItem({ label, value, style, testID: itemTestID }) {
    return (
      <Text
        testID={itemTestID !== undefined ? itemTestID : `picker_item_${String(value)}`}
        style={style}
      >
        {label}
      </Text>
    );
  };

  return { Picker: MockPicker };
});

const selectItems = [
  { label: 'Red', value: 'red' },
  { label: 'Orange', value: 'orange' },
  { label: 'Yellow', value: 'yellow' },
  { label: 'Green', value: 'green' },
  { label: 'Blue', value: 'blue' },
  { label: 'Indigo', value: 'indigo' },
];

const objectSelectItems = [
  { label: 'Red', value: { label: 'red' } },
  { label: 'Orange', value: { label: 'orange' } },
  { label: 'Yellow', value: { label: 'yellow' } },
  { label: 'Green', value: { label: 'green' } },
  { label: 'Blue', value: { label: 'blue' } },
  { label: 'Indigo', value: { label: 'indigo' } },
];

const violet = { label: 'Violet', value: 'violet' };

const placeholder = {
  label: 'Select a color...',
  value: null,
};

const noop = () => {};

const openPicker = () => fireEvent.press(screen.getByTestId('ios_touchable_wrapper'));

const getInputValue = () => screen.getByTestId('text_input').props.value;

const findStyledHostAncestor = (node) => {
  let current = node.parent;
  while (current && !(typeof current.type === 'string' && current.props.style)) {
    current = current.parent;
  }
  return current;
};

describe('RNPickerSelect', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    jest.spyOn(Keyboard, 'dismiss');
    Platform.OS = 'ios';
  });

  describe('when provided an itemKey prop', () => {
    it('sets the selected item via key rather than value', () => {
      const items = [
        { label: '+1 Canada', value: 1, key: 'canada' },
        { label: '+1 USA', value: 1, key: 'usa' },
      ];

      render(
        <RNPickerSelect
          items={items}
          placeholder={placeholder}
          itemKey="usa"
          value={1}
          onValueChange={noop}
        />
      );

      expect(getInputValue()).toEqual('+1 USA');
    });
  });

  it('should set the selected value to state', () => {
    render(<RNPickerSelect items={selectItems} placeholder={placeholder} onValueChange={noop} />);

    openPicker();
    fireEvent(screen.getByTestId('ios_picker'), 'onValueChange', 'orange', 2);
    fireEvent(screen.getByTestId('ios_picker'), 'onValueChange', 'yellow', 3);

    expect(getInputValue()).toEqual('Yellow');
  });

  it('should not return the default InputAccessoryView if custom component is passed in', () => {
    render(
      <RNPickerSelect
        items={selectItems}
        placeholder={placeholder}
        onValueChange={noop}
        InputAccessoryView={(props) => <View {...props} />}
      />
    );

    openPicker();
    expect(screen.queryByTestId('input_accessory_view')).toBeNull();
    expect(screen.getByTestId('custom_input_accessory_view')).toBeTruthy();
  });

  it('should update the orientation state when onOrientationChange is called', () => {
    render(<RNPickerSelect items={[]} onValueChange={noop} />);

    openPicker();
    const getPickerContainerHeight = () =>
      StyleSheet.flatten(findStyledHostAncestor(screen.getByTestId('ios_picker')).props.style)
        .height;

    expect(getPickerContainerHeight()).toEqual(215);

    fireEvent(screen.getByTestId('ios_modal'), 'orientationChange', {
      nativeEvent: { orientation: 'landscape' },
    });

    expect(getPickerContainerHeight()).toEqual(162);
  });

  it('should handle an empty items array', () => {
    render(<RNPickerSelect items={[]} placeholder={{}} onValueChange={noop} />);

    openPicker();
    expect(screen.queryAllByTestId(/^picker_item_/)).toHaveLength(0);
  });

  it('should return the expected option to a callback passed into onSelect', () => {
    const onValueChangeSpy = jest.fn();
    render(
      <RNPickerSelect
        items={selectItems}
        placeholder={placeholder}
        onValueChange={onValueChangeSpy}
      />
    );

    openPicker();
    fireEvent(screen.getByTestId('ios_picker'), 'onValueChange', 'orange', 2);
    expect(onValueChangeSpy).toHaveBeenCalledWith('orange', 2);
  });

  it('should return the expected option to a callback passed into onSelect when the value is an object', () => {
    const onValueChangeSpy = jest.fn();
    render(
      <RNPickerSelect
        items={objectSelectItems}
        placeholder={placeholder}
        onValueChange={onValueChangeSpy}
      />
    );

    openPicker();
    fireEvent(screen.getByTestId('ios_picker'), 'onValueChange', objectSelectItems[5].value, 5);
    expect(onValueChangeSpy).toHaveBeenCalledWith(objectSelectItems[5].value, 5);
  });

  it('should show the picker when pressed', () => {
    render(<RNPickerSelect items={selectItems} placeholder={placeholder} onValueChange={noop} />);

    openPicker();
    expect(screen.getByTestId('ios_modal').props.visible).toEqual(true);
  });

  it('should not show the picker when pressed if disabled', () => {
    render(
      <RNPickerSelect items={selectItems} placeholder={placeholder} onValueChange={noop} disabled />
    );

    openPicker();
    expect(screen.queryByTestId('ios_modal')).toBeNull();
  });

  it('should show the value "RED" in the TextInput instead of the label "Red" when the inputLabel is set', () => {
    const items = [
      { label: 'Red', value: 'red', inputLabel: 'RED' },
      { label: 'Orange', value: 'orange' },
    ];

    render(<RNPickerSelect items={items} placeholder={{}} onValueChange={noop} value="red" />);

    expect(getInputValue()).toEqual('RED');
  });

  it('should update the selected value when the `value` prop updates and call the onValueChange cb', () => {
    const onValueChangeSpy = jest.fn();
    const renderWithValue = (value) => (
      <RNPickerSelect
        items={selectItems}
        placeholder={{}}
        onValueChange={onValueChangeSpy}
        value={value}
      />
    );
    const { rerender } = render(renderWithValue('red'));

    expect(getInputValue()).toEqual('Red');

    rerender(renderWithValue('orange'));
    expect(onValueChangeSpy).toBeCalledWith('orange', 1);
    expect(getInputValue()).toEqual('Orange');

    rerender(renderWithValue('yellow'));
    expect(onValueChangeSpy).toBeCalledWith('yellow', 2);
    expect(getInputValue()).toEqual('Yellow');
  });

  it('should update the items when the `items` prop updates', () => {
    const { rerender } = render(
      <RNPickerSelect items={selectItems} placeholder={placeholder} onValueChange={noop} />
    );

    openPicker();
    // 6 items + 1 placeholder
    expect(screen.queryAllByTestId(/^picker_item_/)).toHaveLength(7);

    rerender(
      <RNPickerSelect
        items={selectItems.concat([violet])}
        placeholder={placeholder}
        onValueChange={noop}
      />
    );
    expect(screen.queryAllByTestId(/^picker_item_/)).toHaveLength(8);
  });

  it('should handle having no placeholder', () => {
    render(<RNPickerSelect items={selectItems} placeholder={{}} onValueChange={noop} />);

    openPicker();
    expect(screen.queryAllByTestId(/^picker_item_/)).toHaveLength(6);
  });

  it('should show the icon container when the Icon prop receives a component', () => {
    render(<RNPickerSelect items={selectItems} onValueChange={noop} Icon={() => <View />} />);

    expect(screen.getByTestId('icon_container')).toBeTruthy();
  });

  it('should not show the icon container when the Icon prop is empty', () => {
    render(<RNPickerSelect items={selectItems} onValueChange={noop} />);

    expect(screen.queryByTestId('icon_container')).toBeNull();
  });

  it('should call Keyboard.dismiss when opened', () => {
    render(<RNPickerSelect items={selectItems} onValueChange={noop} />);

    openPicker();

    expect(Keyboard.dismiss).toHaveBeenCalledTimes(1);
  });

  it("should reset to the first item (typically the placeholder) if a value is passed in that doesn't exist in the `items` array", () => {
    const { rerender } = render(
      <RNPickerSelect
        items={selectItems}
        placeholder={placeholder}
        onValueChange={noop}
        value={undefined}
      />
    );

    openPicker();
    fireEvent(screen.getByTestId('ios_picker'), 'onValueChange', 'orange', 2);
    expect(getInputValue()).toEqual('Orange');

    rerender(
      <RNPickerSelect
        items={selectItems}
        placeholder={placeholder}
        onValueChange={noop}
        value="violet"
      />
    );
    expect(getInputValue()).toEqual(placeholder.label);
  });

  it('should set the selected value to state (Android)', () => {
    Platform.OS = 'android';
    render(<RNPickerSelect items={selectItems} onValueChange={noop} />);

    fireEvent(screen.getByTestId('android_picker'), 'onValueChange', 'orange', 2);
    expect(screen.getByTestId('android_picker').props.selectedValue).toEqual('orange');
  });

  it('should render the headless component when a child is passed in (Android)', () => {
    Platform.OS = 'android';
    render(
      <RNPickerSelect items={selectItems} onValueChange={noop}>
        <View />
      </RNPickerSelect>
    );

    expect(
      screen.getByTestId('android_picker_headless', { includeHiddenElements: true })
    ).toBeTruthy();
  });

  it('should set the selected value to state (Web)', () => {
    Platform.OS = 'web';
    render(<RNPickerSelect items={selectItems} onValueChange={noop} />);

    fireEvent(screen.getByTestId('web_picker'), 'onValueChange', 'orange', 2);
    expect(screen.getByTestId('web_picker').props.selectedValue).toEqual('orange');
  });

  it('should call the onDonePress callback when set (iOS)', () => {
    const onDonePressSpy = jest.fn();
    render(
      <RNPickerSelect items={selectItems} onValueChange={noop} onDonePress={onDonePressSpy} />
    );

    openPicker();
    fireEvent.press(screen.getByTestId('done_button'));

    expect(onDonePressSpy).toHaveBeenCalledWith();
    expect(onDonePressSpy).toHaveBeenCalledTimes(1);
  });

  it('should update the Done styling during a press (iOS)', () => {
    render(<RNPickerSelect items={selectItems} onValueChange={noop} />);

    openPicker();
    const doneButton = screen.getByTestId('done_button');
    const getDoneTextStyle = () => screen.getByTestId('done_text').props.style;
    const stylesBefore = getDoneTextStyle();

    fireEvent(doneButton, 'pressIn');
    expect(getDoneTextStyle()).not.toEqual(stylesBefore);

    fireEvent(doneButton, 'pressOut');
    expect(getDoneTextStyle()).toEqual(stylesBefore);
  });

  it('should call the onShow callback when set (iOS)', () => {
    const onShowSpy = jest.fn();
    render(
      <RNPickerSelect items={selectItems} onValueChange={noop} modalProps={{ onShow: onShowSpy }} />
    );

    openPicker();
    fireEvent(screen.getByTestId('ios_modal'), 'show');
    expect(onShowSpy).toHaveBeenCalledWith();
  });

  it('should call the onDismiss callback when set (iOS)', () => {
    const onDismissSpy = jest.fn();
    render(
      <RNPickerSelect
        items={selectItems}
        onValueChange={noop}
        modalProps={{ onDismiss: onDismissSpy }}
      />
    );

    openPicker();
    fireEvent(screen.getByTestId('ios_modal'), 'dismiss');
    expect(onDismissSpy).toHaveBeenCalledWith();
  });

  it('should call the onOpen callback when set (iOS)', () => {
    const onOpenSpy = jest.fn();
    render(<RNPickerSelect items={selectItems} onValueChange={noop} onOpen={onOpenSpy} />);

    openPicker();
    expect(onOpenSpy).toHaveBeenCalledWith();
  });

  it('should call the onOpen callback when set (Android)', () => {
    Platform.OS = 'android';
    const onOpenSpy = jest.fn();
    render(
      <RNPickerSelect
        items={selectItems}
        onValueChange={noop}
        onOpen={onOpenSpy}
        useNativeAndroidPickerStyle={false}
      />
    );

    fireEvent.press(screen.getByTestId('android_touchable_wrapper'));
    expect(onOpenSpy).toHaveBeenCalledWith();
  });

  it('should use a View when fixAndroidTouchableBug=true (Android)', () => {
    Platform.OS = 'android';
    render(
      <RNPickerSelect
        items={selectItems}
        onValueChange={noop}
        useNativeAndroidPickerStyle={false}
        fixAndroidTouchableBug
      />
    );

    expect(screen.getByTestId('android_touchable_wrapper').parent.type).toBe(View);
  });

  describe('Android headless mode accessibility', () => {
    beforeEach(() => {
      Platform.OS = 'android';
    });

    const renderHeadless = (props = {}) =>
      render(
        <RNPickerSelect
          items={selectItems}
          onValueChange={noop}
          useNativeAndroidPickerStyle={false}
          {...props}
        />
      );

    const getWrapperProps = () => screen.getByTestId('android_touchable_wrapper').props;

    it('should have accessibility props on the wrapper (Android headless)', () => {
      renderHeadless({ pickerProps: { accessibilityLabel: 'Select an item' } });

      const props = getWrapperProps();

      expect(props.accessible).toEqual(true);
      expect(props.accessibilityRole).toEqual('combobox');
      expect(props.accessibilityLabel).toEqual('Select an item');
      expect(props.accessibilityState).toEqual({ disabled: false });
      expect(props.accessibilityActions).toEqual([{ name: 'activate' }]);
      expect(props.onAccessibilityAction).toBeDefined();
    });

    it('should use accessibilityLabel from pickerProps (Android headless)', () => {
      renderHeadless({
        placeholder: {},
        value: 'orange',
        pickerProps: { accessibilityLabel: 'Choose a color' },
      });

      expect(getWrapperProps().accessibilityLabel).toEqual('Choose a color');
    });

    it('should have undefined accessibilityLabel when not provided via pickerProps (Android headless)', () => {
      renderHeadless({ placeholder: {}, value: 'orange' });

      expect(getWrapperProps().accessibilityLabel).toBeUndefined();
    });

    it('should have importantForAccessibility on inner container (Android headless)', () => {
      renderHeadless();

      const innerContainer = screen.getByTestId('android_touchable_wrapper').children[0];

      expect(innerContainer.props.importantForAccessibility).toEqual('no-hide-descendants');
    });

    it('should not trigger picker when disabled and accessibility action is called (Android headless)', () => {
      renderHeadless({ disabled: true });

      const { onAccessibilityAction } = getWrapperProps();

      expect(() => {
        onAccessibilityAction({ nativeEvent: { actionName: 'activate' } });
      }).not.toThrow();
    });

    it('should set accessibilityState.disabled to true when disabled (Android headless)', () => {
      renderHeadless({ disabled: true });

      expect(getWrapperProps().accessibilityState).toEqual({ disabled: true });
    });

    it('should call pickerRef.focus() when accessibility action "activate" is triggered (Android headless)', () => {
      const mockFocus = jest.fn();
      renderHeadless({ pickerProps: { ref: { current: { focus: mockFocus } } } });

      act(() => {
        getWrapperProps().onAccessibilityAction({ nativeEvent: { actionName: 'activate' } });
      });

      expect(mockFocus).toHaveBeenCalledTimes(1);
    });

    it('should not call pickerRef.focus() for non-activate actions (Android headless)', () => {
      const mockFocus = jest.fn();
      renderHeadless({ pickerProps: { ref: { current: { focus: mockFocus } } } });

      act(() => {
        getWrapperProps().onAccessibilityAction({ nativeEvent: { actionName: 'longpress' } });
      });

      expect(mockFocus).not.toHaveBeenCalled();
    });
  });

  describe('iOS mode accessibility', () => {
    const getWrapperProps = () => screen.getByTestId('ios_touchable_wrapper').props;

    it('should have accessibility props on the wrapper (iOS)', () => {
      render(
        <RNPickerSelect
          items={selectItems}
          onValueChange={noop}
          pickerProps={{ accessibilityLabel: 'Select a language' }}
        />
      );

      const props = getWrapperProps();

      expect(props.accessible).toEqual(true);
      expect(props.accessibilityRole).toEqual('button');
      expect(props.accessibilityLabel).toEqual('Select a language');
      expect(props.accessibilityState).toEqual({ disabled: false, expanded: false });
    });

    it('should use accessibilityLabel from pickerProps (iOS)', () => {
      render(
        <RNPickerSelect
          items={selectItems}
          onValueChange={noop}
          pickerProps={{ accessibilityLabel: 'Choose a color' }}
        />
      );

      expect(getWrapperProps().accessibilityLabel).toEqual('Choose a color');
    });

    it('should have undefined accessibilityLabel when not provided via pickerProps (iOS)', () => {
      render(<RNPickerSelect items={selectItems} onValueChange={noop} />);

      expect(getWrapperProps().accessibilityLabel).toBeUndefined();
    });

    it('should set accessibilityState.expanded to true when picker is open (iOS)', () => {
      render(<RNPickerSelect items={selectItems} onValueChange={noop} />);

      openPicker();

      expect(getWrapperProps().accessibilityState).toEqual({ disabled: false, expanded: true });
    });

    it('should set accessibilityState.disabled to true when disabled (iOS)', () => {
      render(<RNPickerSelect items={selectItems} onValueChange={noop} disabled />);

      expect(getWrapperProps().accessibilityState).toEqual({ disabled: true, expanded: false });
    });

    it('should have accessibilityRole button on Done button (iOS)', () => {
      render(<RNPickerSelect items={selectItems} onValueChange={noop} />);

      openPicker();
      const doneButton = screen.getByTestId('done_button');

      expect(doneButton.props.accessibilityRole).toEqual('button');
      expect(doneButton.props.accessibilityLabel).toEqual('Done');
    });

    it('should use custom doneText as accessibilityLabel on Done button (iOS)', () => {
      render(<RNPickerSelect items={selectItems} onValueChange={noop} doneText="Confirm" />);

      openPicker();

      expect(screen.getByTestId('done_button').props.accessibilityLabel).toEqual('Confirm');
    });

    it('should announce the dismiss overlay as a button labeled Dismiss by default (iOS)', () => {
      render(<RNPickerSelect items={selectItems} onValueChange={noop} />);

      openPicker();
      const dismissOverlay = screen.getByTestId('ios_modal_top');

      expect(dismissOverlay.props.accessibilityRole).toEqual('button');
      expect(dismissOverlay.props.accessibilityLabel).toEqual('Dismiss');
    });

    it('should use custom dismissText as accessibilityLabel on the dismiss overlay (iOS)', () => {
      render(<RNPickerSelect items={selectItems} onValueChange={noop} dismissText="Close" />);

      openPicker();

      expect(screen.getByTestId('ios_modal_top').props.accessibilityLabel).toEqual('Close');
    });
  });

  it('should call the onClose callback when set', () => {
    const onCloseSpy = jest.fn();
    render(<RNPickerSelect items={selectItems} onValueChange={noop} onClose={onCloseSpy} />);

    openPicker();
    fireEvent.press(screen.getByTestId('done_button'));

    expect(onCloseSpy).toHaveBeenCalledWith(true);
  });

  it('should close the modal when the empty area above the picker is tapped', () => {
    render(<RNPickerSelect items={selectItems} onValueChange={noop} />);

    openPicker();
    expect(screen.getByTestId('ios_modal').props.visible).toEqual(true);

    fireEvent.press(screen.getByTestId('ios_modal_top'));
    expect(screen.queryByTestId('ios_modal')).toBeNull();
  });

  it('should use the dark theme when `darkTheme` prop is provided on iOS', () => {
    render(<RNPickerSelect items={selectItems} onValueChange={noop} darkTheme />);

    openPicker();
    const { style } = screen.getByTestId('input_accessory_view').props;

    expect(StyleSheet.flatten(style)).toHaveProperty('backgroundColor', '#232323');
  });

  it('should apply custom styles to dropdown items', () => {
    const customDropdownItemStyle = { backgroundColor: '#d0d4da', color: '#000' };

    render(
      <RNPickerSelect
        items={selectItems}
        placeholder={placeholder}
        onValueChange={noop}
        dropdownItemStyle={customDropdownItemStyle}
      />
    );

    openPicker();
    selectItems.forEach(({ value }) => {
      expect(screen.getByTestId(`picker_item_${value}`).props.style).toEqual(
        customDropdownItemStyle
      );
    });
  });

  it('should apply custom styles to the active dropdown item', () => {
    const customActiveItemStyle = { backgroundColor: '#d0d4da', color: '#000' };
    const items = [
      { label: 'Item 1', value: 'item1', key: '1' },
      { label: 'Item 2', value: 'item2', key: '2' },
    ];

    render(
      <RNPickerSelect
        items={items}
        placeholder={{ label: 'Select an item...', value: null }}
        onValueChange={noop}
        activeItemStyle={customActiveItemStyle}
        value="item2"
      />
    );

    openPicker();
    expect(screen.getByTestId('picker_item_item2').props.style).toEqual(customActiveItemStyle);
  });
});
