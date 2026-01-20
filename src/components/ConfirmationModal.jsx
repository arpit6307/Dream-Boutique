import React from 'react';
import { Modal, Button } from 'react-bootstrap';
import { FaExclamationTriangle } from 'react-icons/fa';

const ConfirmationModal = ({ show, onHide, onConfirm, title, message, confirmText = "Yes, Confirm", cancelText = "Cancel", variant = "danger" }) => {
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static" keyboard={false}>
      <Modal.Body className="text-center p-4">
        <div className={`mb-3 text-${variant}`}>
          <FaExclamationTriangle size={50} />
        </div>
        <h4 className="fw-bold mb-2">{title}</h4>
        <p className="text-muted mb-4">{message}</p>
        
        <div className="d-flex gap-2 justify-content-center">
          <Button variant="outline-secondary" className="px-4 rounded-0 fw-bold" onClick={onHide}>
            {cancelText}
          </Button>
          <Button variant={variant} className="px-4 rounded-0 fw-bold" onClick={onConfirm}>
            {confirmText}
          </Button>
        </div>
      </Modal.Body>
    </Modal>
  );
};

export default ConfirmationModal;