import React, { useState } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useMutation } from '@apollo/client';
import Auth from '../../../utils/auth';
import { LOGIN_USER } from '../gql/mutations';

const Login = () => {
    const [submitError, setSubmitError] = useState('');

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm();

    const [login] = useMutation(LOGIN_USER);

    if (Auth.loggedIn()) {
        return <Navigate to={Auth.getReferrer()} />;
    }

    const onLogin = async (formData) => {
        setSubmitError('');
        try {
            const { data } = await login({
                variables: {
                    email: formData.email.toLowerCase(),
                    password: formData.password,
                },
            });
            Auth.login(data.login.token);
        } catch (err) {
            setSubmitError(err.message.replace('GraphQL error: ', ''));
        }
    };

    return (
        <div className="authPage">
            <div className="authCard">
                <h1 className="authTitle">Anjuman e Burhani</h1>
                <p className="authSubtitle">Umoor Mawarid Bashariyah</p>

                {submitError && (
                    <div className="formSubmitError">{submitError}</div>
                )}

                <form onSubmit={handleSubmit(onLogin)} noValidate>
                    <div className="formGroup">
                        <label htmlFor="login-email">Email</label>
                        <input
                            id="login-email"
                            type="email"
                            autoComplete="email"
                            {...register('email', { required: 'Email is required' })}
                        />
                        {errors.email && (
                            <span className="formError">{errors.email.message}</span>
                        )}
                    </div>

                    <div className="formGroup">
                        <label htmlFor="login-password">Password</label>
                        <input
                            id="login-password"
                            type="password"
                            autoComplete="current-password"
                            {...register('password', { required: 'Password is required' })}
                        />
                        {errors.password && (
                            <span className="formError">{errors.password.message}</span>
                        )}
                    </div>

                    <button type="submit" className="btnPrimary">
                        Log In
                    </button>

                    <Link to="/reset" className="forgotLink">
                        Forgot password?
                    </Link>
                </form>
            </div>
        </div>
    );
};

export default Login;
