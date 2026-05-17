import * as yup from 'yup';

export const loginSchema = yup.object({
  identifier: yup
    .string()
    .trim()
    .required('Email ou numero requis')
    .test(
      'email-or-phone',
      'Entre un email ou un numero valide',
      (value) => {
        if (!value) return false;
        const email = /\S+@\S+\.\S+/;
        const phone = /^\+?[0-9]{8,15}$/;
        return email.test(value) || phone.test(value);
      },
    ),
  password: yup
    .string()
    .required('Mot de passe requis')
    .min(8, 'Mot de passe trop court'),
});

export const registerSchema = yup.object({
  fullName: yup
    .string()
    .trim()
    .required('Nom complet requis')
    .min(3, 'Nom trop court'),
  email: yup.string().trim().required('Email requis').email('Email invalide'),
  phone: yup
    .string()
    .trim()
    .required('Numero requis')
    .matches(/^\+?[0-9]{8,15}$/, 'Numero invalide'),
  password: yup
    .string()
    .required('Mot de passe requis')
    .min(8, 'Mot de passe trop court'),
  confirmPassword: yup
    .string()
    .required('Confirmation requise')
    .oneOf([yup.ref('password')], 'Les mots de passe ne correspondent pas'),
  acceptedTerms: yup
    .boolean()
    .defined()
    .oneOf([true], 'Tu dois accepter les conditions'),
});
