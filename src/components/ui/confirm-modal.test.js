import { render, screen, fireEvent } from '@testing-library/react';
import { ConfirmModal } from './confirm-modal';

function setup(props = {}) {
  const onClose = jest.fn();
  const onConfirm = jest.fn();
  const utils = render(
    <ConfirmModal
      isOpen={true}
      onClose={onClose}
      onConfirm={onConfirm}
      title="Remove Item"
      message="Are you sure you want to remove this item?"
      {...props}
    />
  );
  return { ...utils, onClose, onConfirm };
}

describe('ConfirmModal', () => {
  test('when isOpen is false, the title text is not present in the document', () => {
    render(
      <ConfirmModal
        isOpen={false}
        onClose={jest.fn()}
        onConfirm={jest.fn()}
        title="Remove Item"
        message="Are you sure you want to remove this item?"
      />
    );

    expect(screen.queryByText('Remove Item')).not.toBeInTheDocument();
  });

  test('when isOpen is true, the title and message both render', () => {
    setup();

    expect(screen.getByText('Remove Item')).toBeInTheDocument();
    expect(screen.getByText('Are you sure you want to remove this item?')).toBeInTheDocument();
  });

  test('clicking the confirm button calls onConfirm', () => {
    const { onConfirm } = setup();

    fireEvent.click(screen.getByText('Confirm'));

    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  test('clicking the cancel button calls onClose and does not call onConfirm', () => {
    const { onClose, onConfirm } = setup();

    fireEvent.click(screen.getByText('Cancel'));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  test('clicking the backdrop calls onClose', () => {
    const { container, onClose } = setup();

    const backdrop = container.querySelector('.absolute.inset-0');
    fireEvent.click(backdrop);

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('pressing Escape calls onClose', () => {
    const { onClose } = setup();

    fireEvent.keyDown(window, { key: 'Escape' });

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('pressing Enter calls both onConfirm and onClose', () => {
    const { onConfirm, onClose } = setup();

    fireEvent.keyDown(window, { key: 'Enter' });

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('when isDestructive is true (default), the confirm button carries the destructive class', () => {
    setup();

    expect(screen.getByText('Confirm')).toHaveClass('bg-red-500');
  });

  test('when isDestructive is explicitly false, the confirm button does not carry the destructive class', () => {
    setup({ isDestructive: false });

    expect(screen.getByText('Confirm')).not.toHaveClass('bg-red-500');
  });

  test('when isLoading is true, confirm text is replaced by loading copy and both buttons are disabled', () => {
    const { onConfirm } = setup({ isLoading: true });

    expect(screen.queryByText('Confirm')).not.toBeInTheDocument();
    expect(screen.getByText('Wait...')).toBeInTheDocument();
    expect(screen.getByText('Wait...').closest('button')).toBeDisabled();
    expect(screen.getByText('Cancel')).toBeDisabled();

    fireEvent.click(screen.getByText('Wait...').closest('button'));
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
