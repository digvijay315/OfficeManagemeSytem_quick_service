import Swal from 'sweetalert2';

// Configure SweetAlert to use cohesive theme styles
const customSwal = Swal.mixin({
  customClass: {
    popup: 'rounded-2xl',
    confirmButton:
      'bg-indigo-600 text-white px-5 py-2.5 rounded-xl font-semibold hover:bg-indigo-700 mx-1.5 inline-block shadow-sm transition-colors',
    cancelButton:
      'bg-slate-100 text-slate-700 px-5 py-2.5 rounded-xl font-semibold hover:bg-slate-200 mx-1.5 inline-block transition-colors',
  },
  buttonsStyling: false,
});

export const showAlert = (title, text, icon = 'info') => {
  return customSwal.fire({
    title,
    text,
    icon,
  });
};

export const showLoader = (title = 'Please wait...', text = 'Processing your request') => {
  customSwal.fire({
    title,
    text,
    allowOutsideClick: false,
    didOpen: () => {
      Swal.showLoading();
    },
  });
};

export const closeLoader = () => {
  customSwal.close();
};

export const showConfirm = async (title, text, confirmText = 'Yes, do it!') => {
  const result = await customSwal.fire({
    title,
    text,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: 'Cancel',
  });
  return result.isConfirmed;
};

export default customSwal;
