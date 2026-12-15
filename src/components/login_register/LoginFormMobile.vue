<template>
  <LoginRegisterFormCore
    ref="loginFormRef"
    :default-tab="defaultTab"
    :login-setting="loginSetting"
    @register-success="handleRegisterSuccess"
    @login-success="handleLoginSuccess"
    @open-reset-password="emit('open-reset-password')"
  >
    <template
      #default="{
        activeTab,
        activeLoginMethod,
        activeSignupMethod,
        loginMethodTabs,
        signupMethodTabs,
        signinAreaCode,
        signupAreaCode,
        showPassword,
        showConfirmPassword,
        formData,
        checkboxAnimating,
        countdown,
        isSigninValid,
        isSignupValid,
        showSigninPassword,
        showSigninSmsCode,
        showSigninCaptcha,
        showSignupPassword,
        showSignupSmsCode,
        showSignupCaptcha,
        showSignupInvitationCode,
        captchaImageUrl,
        isCaptchaLoading,
        setActiveLoginMethod,
        setActiveSignupMethod,
        setSigninAreaCode,
        setSignupAreaCode,
        togglePassword,
        toggleConfirmPassword,
        handleCheckboxClick,
        handleLogin,
        handleRegister,
        handleSendCode,
        openResetPassword,
        handleSigninUsernameInput,
        handleSigninUsernameCompositionStart,
        handleSigninUsernameCompositionEnd,
        handleSigninPhoneInput,
        handleSignupUsernameInput,
        handleSignupUsernameCompositionStart,
        handleSignupUsernameCompositionEnd,
        handleSignupPhoneInput,
        handleSignupCodeInput,
        handleSigninPasswordInput,
        handleSigninSmsCodeInput,
        handleSigninCaptchaInput,
        refreshSigninCaptcha,
        handleSignupCaptchaInput,
        refreshSignupCaptcha,
        handleSignupPasswordInput,
        handleSignupConfirmPasswordInput,
        handleSignupInvitationCodeInput
      }"
    >
      <teleport to="body" disabled>
        <transition
          name="drawer-mask"
          @before-enter="prepareDrawerEnter"
          @before-leave="freezeLeavingDrawer"
        >
          <div
            v-if="visible"
            class="auth-mobile-overlay z-[10000]"
            :class="
              documentScroll ? 'relative min-h-dvh' : 'fixed inset-0 bg-mask-60-1 overflow-hidden'
            "
            :style="{ zIndex: props.overlayZIndex }"
            @click="handleDismiss"
          >
            <transition
              name="drawer-slide"
              @before-enter="prepareDrawerEnter"
              @before-leave="freezeLeavingDrawer"
            >
              <div
                v-if="showDrawer"
                class="auth-mobile-drawer w-full border-solid border-transparent border-t-[length:env(safe-area-inset-top,0rem)] border-b-[length:env(safe-area-inset-bottom,0rem)] shadow-2xl"
                :class="
                  documentScroll
                    ? 'relative min-h-dvh'
                    : 'absolute right-0 top-0 h-full overflow-y-auto bg-bg-1 bg-[image:var(--auth-page-gradient)]'
                "
                @click.stop
              >
                <div class="auth-mobile-hero relative h-[min(77.2vw,340px)] w-full overflow-hidden">
                  <div class="pointer-events-none absolute inset-x-0 top-0 aspect-[1125/868]">
                    <LottiePlayer
                      path="/lottie/login/app/data.json"
                      class="h-full w-full"
                      :fallback-src="h5BackgroundImage"
                      @failed="handleH5BackgroundError"
                    />
                  </div>
                  <div
                    class="auth-mobile-hero-top-mask pointer-events-none absolute inset-x-0 top-0 z-[1] h-[95px]"
                  />
                  <div
                    class="auth-mobile-hero-bottom-mask pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-[43px]"
                  />
                  <div
                    class="absolute inset-x-[14px] top-[9px] z-[2] flex items-center justify-between gap-3"
                  >
                    <SmartImage
                      v-if="logoUrl"
                      :src="logoUrl"
                      alt=""
                      class="h-[49px] w-[150px] max-w-[58%] object-contain object-left"
                    />
                    <MainLogoIcon v-else class="h-[49px] w-[150px] max-w-[58%] text-text-1" />
                    <button
                      type="button"
                      class="auth-mobile-browse flex h-[29px] shrink-0 items-center gap-1 rounded-full border border-opacity-10 bg-bg-6 px-2 text-xs font-medium text-text-1"
                      @click="handleGuestContinue"
                    >
                      {{ t('loginRegister.justBrowsing') }}
                      <BrowseArrowIcon class="size-4 shrink-0" />
                    </button>
                  </div>
                </div>

                <div class="auth-mobile-form -mt-3 px-[14px] pb-8">
                  <!-- <div
                class="flex items-center justify-end gap-2 text-[14px] mb-4 font-[800] text-text-2 cursor-pointer"
              >
                <span>下载App，开启更多精彩</span>
                <ExternalIcon class="w-5 h-5 fill-none" />
              </div> -->

                  <template v-if="activeTab === 'signin'">
                    <div
                      v-if="loginMethodTabs.length > 0"
                      ref="methodTabsRef"
                      class="auth-method-tabs auth-method-tabs-mobile flex gap-6 mb-[20px]"
                    >
                      <button
                        v-for="method in loginMethodTabs"
                        :key="method.key"
                        :data-method="method.key"
                        class="relative min-w-14 pb-1.5 text-base font-[700] font-inter transition-all duration-200 tab-button-new"
                        :class="
                          activeLoginMethod === method.key ? 'text-text-1 is-active' : 'text-text-2'
                        "
                        @click="handleSigninMethodClick(method.key, setActiveLoginMethod)"
                      >
                        <span>{{ method.label }}</span>
                      </button>
                      <div
                        ref="methodIndicatorRef"
                        class="auth-method-indicator auth-method-indicator-mobile"
                      ></div>
                    </div>
                    <!-- 账号 -->
                    <div class="auth-mobile-field-label text-sm font-[700] text-text-1 mb-2">
                      {{ t('common.account') }}
                    </div>
                    <div class="mb-3">
                      <!-- 请输入账号 -->
                      <div ref="signinAreaCodeAnchorRef" class="relative">
                        <KeyIcon
                          v-if="activeLoginMethod === 'username'"
                          class="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5"
                        />
                        <div
                          v-if="activeLoginMethod === 'phone'"
                          class="absolute left-4 top-[21px] z-10 -translate-y-1/2"
                        >
                          <button
                            type="button"
                            class="flex items-center gap-1 text-[var(--color-theme-level-1)] text-base font-[700]"
                            @click.stop="toggleSigninAreaCodeDropdown"
                          >
                            <span>{{ getSelectedPhoneAreaCode(signinAreaCode).display }}</span>
                            <XiaIcon
                              class="w-3 h-3 transition-transform duration-200"
                              :class="isSigninAreaCodeDropdownOpen ? 'rotate-180' : ''"
                            />
                          </button>
                        </div>
                        <input
                          :value="
                            activeLoginMethod === 'username'
                              ? formData.signin.usernameAccount
                              : formData.signin.phoneAccount
                          "
                          type="text"
                          :inputmode="activeLoginMethod === 'phone' ? 'numeric' : 'text'"
                          :placeholder="
                            activeLoginMethod === 'username'
                              ? t('common.enter_username')
                              : t('common.enter_account')
                          "
                          class="auth-input-placeholder w-full h-[42px] bg-input-3 border border-input-2 rounded-lg text-text-1 text-sm font-[700] focus:outline-none focus:border-theme-primary placeholder:text-text-3 placeholder:text-sm placeholder:font-[400]"
                          :class="activeLoginMethod === 'phone' ? 'pl-[78px]' : 'pl-[44px]'"
                          @compositionstart="
                            activeLoginMethod === 'username'
                              ? handleSigninUsernameCompositionStart($event)
                              : undefined
                          "
                          @compositionend="
                            activeLoginMethod === 'username'
                              ? handleSigninUsernameCompositionEnd($event)
                              : undefined
                          "
                          @input="
                            activeLoginMethod === 'username'
                              ? handleSigninUsernameInput($event)
                              : handleSigninPhoneInput($event)
                          "
                        />
                      </div>
                    </div>

                    <!-- 密码 -->
                    <div
                      v-if="showSigninPassword"
                      class="auth-mobile-field-label text-sm font-[700] text-text-1 mb-2"
                    >
                      {{ t('common.password') }}
                    </div>
                    <div v-if="showSigninPassword" class="mb-3">
                      <div class="relative">
                        <PasswordIcon class="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5" />
                        <!-- 请输入密码 -->
                        <input
                          :key="`signin-password-${activeLoginMethod}`"
                          :value="formData.signin.password"
                          :type="showPassword.signin ? 'text' : 'password'"
                          :placeholder="t('common.enter_password')"
                          class="auth-input-placeholder w-full h-[42px] pl-[44px] pr-11 bg-input-3 border border-input-2 rounded-lg text-text-1 text-sm font-[700] focus:outline-none focus:border-theme-primary placeholder:text-text-3 placeholder:text-sm placeholder:font-[400]"
                          :class="showPassword.signin ? '' : 'auth-password-mask'"
                          @input="handleSigninPasswordInput"
                        />
                        <button
                          type="button"
                          class="absolute right-4 top-1/2 -translate-y-1/2 flex items-center justify-center"
                          @click="togglePassword('signin')"
                        >
                          <EyeIcon v-if="showPassword.signin" class="w-5 h-5 text-text-2" />
                          <EyeOffIcon v-else class="w-5 h-5 text-text-2" />
                        </button>
                      </div>
                    </div>

                    <!-- 记住我 & 忘记密码 -->
                    <template v-if="showSigninSmsCode">
                      <div class="auth-mobile-field-label text-sm font-[700] text-text-1 mb-2">
                        {{ t('common.verification') }}
                      </div>
                      <div class="mb-3">
                        <div class="relative">
                          <SafeIcon class="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5" />
                          <input
                            :value="formData.signin.smsCode"
                            type="text"
                            inputmode="numeric"
                            :placeholder="t('common.enter_verification')"
                            class="auth-input-placeholder w-full h-[42px] pl-[44px] pr-[92px] bg-input-3 border border-input-2 rounded-lg text-text-1 text-sm font-[700] focus:outline-none focus:border-theme-primary placeholder:text-text-3 placeholder:text-sm placeholder:font-[400]"
                            @input="handleSigninSmsCodeInput"
                          />
                          <button
                            type="button"
                            class="absolute right-4 top-1/2 -translate-y-1/2 h-7 min-w-[70px] px-2 text-xs font-[500] rounded-lg transition-opacity"
                            :class="
                              countdown > 0
                                ? 'bg-opacity-6 text-text-2 cursor-not-allowed'
                                : 'bg-secondary-3 text-theme-primary'
                            "
                            :disabled="countdown > 0"
                            @click="handleSendCode"
                          >
                            {{ countdown > 0 ? `${countdown}s` : t('common.get_code') }}
                          </button>
                        </div>
                      </div>
                    </template>

                    <template v-if="showSigninCaptcha">
                      <div class="auth-mobile-field-label text-sm font-[700] text-text-1 mb-2">
                        {{ t('common.captcha') }}
                      </div>
                      <div class="mb-3">
                        <div class="relative">
                          <SafeIcon class="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5" />
                          <input
                            :value="formData.signin.captchaCode"
                            type="text"
                            :placeholder="t('common.enter_captcha')"
                            class="auth-input-placeholder w-full h-[42px] pl-[44px] pr-[116px] bg-input-3 border border-input-2 rounded-lg text-text-1 text-sm font-[700] focus:outline-none focus:border-theme-primary placeholder:text-text-3 placeholder:text-sm placeholder:font-[400]"
                            @input="handleSigninCaptchaInput"
                          />
                          <button
                            type="button"
                            class="absolute right-[14px] top-1/2 -translate-y-1/2 w-[90px] h-[30px] rounded-[8px] overflow-hidden bg-bg-2 border border-input-2 flex items-center justify-center text-xs text-text-2"
                            @click="refreshSigninCaptcha"
                          >
                            <img
                              v-if="captchaImageUrl"
                              :src="captchaImageUrl"
                              alt=""
                              class="w-full h-full object-cover"
                            />
                            <span v-else>{{
                              isCaptchaLoading ? t('common.loading') : t('common.captcha')
                            }}</span>
                          </button>
                        </div>
                      </div>
                    </template>

                    <div v-if="showSigninPassword" class="flex items-center justify-between">
                      <label
                        class="flex items-center cursor-pointer"
                        @click="handleCheckboxClick('rememberMe')"
                      >
                        <div
                          class="w-3.5 h-3.5 rounded border transition-all duration-200 flex items-center justify-center"
                          :class="
                            formData.signin.rememberMe
                              ? 'bg-theme-primary border-theme-primary'
                              : 'bg-transparent border-text-3'
                          "
                        >
                          <CheckIcon
                            v-if="formData.signin.rememberMe"
                            class="h-3.5 w-3.5 text-icon-3"
                            :class="checkboxAnimating.rememberMe ? 'animate-bounce-forward' : ''"
                          />
                        </div>
                        <!-- 记住我 -->
                        <span class="ml-2 text-sm font-[400] text-text-2">{{
                          t('common.remember_me')
                        }}</span>
                      </label>
                      <!-- 忘记密码 -->
                      <a
                        href="#"
                        class="text-text-2 text-sm font-[400]"
                        @click.prevent="openResetPassword"
                        >{{ t('common.forget_password') }}?</a
                      >
                    </div>

                    <!-- 登录 -->
                    <button
                      class="btn-primary w-full h-[40px] mt-[40px] rounded-lg text-sm font-[700] text-text-4 transition-all"
                      :class="{ 'opacity-60 cursor-not-allowed': !isSigninValid }"
                      :disabled="!isSigninValid"
                      @click="handleLogin"
                    >
                      {{ t('home.sign_In') }}
                    </button>

                    <div class="text-center text-sm font-[700] text-text-2 mt-[20px]">
                      {{ t('common.no_account') }}
                      <button
                        type="button"
                        class="text-theme-primary"
                        @click="handleAuthTabSwitch('signup')"
                      >
                        {{ t('common.sign_up_now') }}
                      </button>
                    </div>
                  </template>

                  <template v-else-if="activeTab === 'signup'">
                    <div
                      v-if="signupMethodTabs.length > 0"
                      ref="methodTabsRef"
                      class="auth-method-tabs auth-method-tabs-mobile flex gap-6 mb-[20px]"
                    >
                      <button
                        v-for="method in signupMethodTabs"
                        :key="method.key"
                        :data-method="method.key"
                        class="relative min-w-14 pb-1.5 text-base font-[700] font-inter transition-all duration-200 tab-button-new"
                        :class="
                          activeSignupMethod === method.key
                            ? 'text-text-1 is-active'
                            : 'text-text-2'
                        "
                        @click="handleSignupMethodClick(method.key, setActiveSignupMethod)"
                      >
                        <span>{{ method.label }}</span>
                      </button>
                      <div
                        ref="methodIndicatorRef"
                        class="auth-method-indicator auth-method-indicator-mobile"
                      ></div>
                    </div>

                    <!-- 账号 -->
                    <!-- <div class="text-sm font-[700] text-text-1 mb-2">{{ t('common.account') }}</div> -->
                    <div class="mb-3">
                      <!-- 请输入账号 -->
                      <div ref="signupAreaCodeAnchorRef" class="relative">
                        <KeyIcon
                          v-if="activeSignupMethod === 'username'"
                          class="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5"
                        />
                        <div
                          v-if="activeSignupMethod === 'phone'"
                          class="absolute left-4 top-[21px] z-10 -translate-y-1/2"
                        >
                          <button
                            type="button"
                            class="flex items-center gap-1 text-[var(--color-theme-level-1)] text-base font-[700]"
                            @click.stop="toggleSignupAreaCodeDropdown"
                          >
                            <span>{{ getSelectedPhoneAreaCode(signupAreaCode).display }}</span>
                            <XiaIcon
                              class="w-3 h-3 transition-transform duration-200"
                              :class="isSignupAreaCodeDropdownOpen ? 'rotate-180' : ''"
                            />
                          </button>
                        </div>
                        <input
                          :value="
                            activeSignupMethod === 'username'
                              ? formData.signup.usernameAccount
                              : formData.signup.phoneAccount
                          "
                          type="text"
                          :inputmode="activeSignupMethod === 'phone' ? 'numeric' : 'text'"
                          :placeholder="
                            activeSignupMethod === 'username'
                              ? t('common.enter_username')
                              : t('common.enter_account')
                          "
                          class="auth-input-placeholder w-full h-[42px] pr-[3px] bg-input-3 border border-input-2 rounded-lg text-text-1 text-sm font-[700] focus:outline-none focus:border-theme-primary placeholder:text-text-3 placeholder:text-sm placeholder:font-[400]"
                          :class="activeSignupMethod === 'phone' ? 'pl-[78px]' : 'pl-[44px]'"
                          @compositionstart="
                            activeSignupMethod === 'username'
                              ? handleSignupUsernameCompositionStart($event)
                              : undefined
                          "
                          @compositionend="
                            activeSignupMethod === 'username'
                              ? handleSignupUsernameCompositionEnd($event)
                              : undefined
                          "
                          @input="
                            activeSignupMethod === 'username'
                              ? handleSignupUsernameInput($event)
                              : handleSignupPhoneInput($event)
                          "
                        />
                      </div>
                    </div>

                    <template v-if="showSignupSmsCode">
                      <!-- 验证码 -->
                      <!-- <div class="text-sm font-[700] text-text-1 mb-2">
                        {{ t('common.verification') }}
                      </div> -->
                      <div class="mb-3">
                        <div class="relative">
                          <SafeIcon class="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5" />
                          <!-- 请输入验证码 -->
                          <input
                            :value="formData.signup.code"
                            type="text"
                            inputmode="numeric"
                            :placeholder="t('common.enter_verification')"
                            class="auth-input-placeholder w-full h-[42px] pl-[44px] pr-[92px] bg-input-3 border border-input-2 rounded-lg text-text-1 text-sm font-[700] focus:outline-none focus:border-theme-primary placeholder:text-text-3 placeholder:text-sm placeholder:font-[400]"
                            @input="handleSignupCodeInput"
                          />
                          <!-- 获取验证码 -->
                          <button
                            type="button"
                            class="absolute right-4 top-1/2 -translate-y-1/2 h-7 min-w-[70px] px-2 text-xs font-[500] rounded-lg transition-opacity"
                            :class="
                              countdown > 0
                                ? 'bg-opacity-6 text-text-2 cursor-not-allowed'
                                : 'bg-secondary-3 text-theme-primary'
                            "
                            :disabled="countdown > 0"
                            @click="handleSendCode"
                          >
                            {{ countdown > 0 ? `${countdown}s` : t('common.get_code') }}
                          </button>
                        </div>
                      </div>
                    </template>

                    <template v-if="showSignupCaptcha">
                      <!-- <div class="text-sm font-[700] text-text-1 mb-2">
                        {{ t('common.captcha') }}
                      </div> -->
                      <div class="mb-3">
                        <div class="relative">
                          <SafeIcon class="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5" />
                          <input
                            :value="formData.signup.captchaCode"
                            type="text"
                            :placeholder="t('common.enter_captcha')"
                            class="auth-input-placeholder w-full h-[42px] pl-[44px] pr-[116px] bg-input-3 border border-input-2 rounded-lg text-text-1 text-sm font-[700] focus:outline-none focus:border-theme-primary placeholder:text-text-3 placeholder:text-sm placeholder:font-[400]"
                            @input="handleSignupCaptchaInput"
                          />
                          <button
                            type="button"
                            class="absolute right-[14px] top-1/2 -translate-y-1/2 w-[90px] h-[30px] rounded-[8px] overflow-hidden bg-bg-2 border border-input-2 flex items-center justify-center text-xs text-text-2"
                            @click="refreshSignupCaptcha"
                          >
                            <img
                              v-if="captchaImageUrl"
                              :src="captchaImageUrl"
                              alt=""
                              class="w-full h-full object-cover"
                            />
                            <span v-else>{{
                              isCaptchaLoading ? t('common.loading') : t('common.captcha')
                            }}</span>
                          </button>
                        </div>
                      </div>
                    </template>

                    <template v-if="showSignupPassword">
                      <!-- 密码 -->
                      <!-- <div class="text-sm font-[700] text-text-1 mb-2">
                        {{ t('common.password') }}
                      </div> -->
                      <div class="mb-3">
                        <div class="relative">
                          <PasswordIcon class="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5" />
                          <!-- 请输入密码 -->
                          <input
                            :value="formData.signup.password"
                            :type="showPassword.signup ? 'text' : 'password'"
                            :placeholder="t('common.enter_password')"
                            class="auth-input-placeholder w-full h-[42px] pl-[44px] pr-11 bg-input-3 border border-input-2 rounded-lg text-text-1 text-sm font-[700] focus:outline-none focus:border-theme-primary placeholder:text-text-3 placeholder:text-sm placeholder:font-[400]"
                            :class="showPassword.signup ? '' : 'auth-password-mask'"
                            @input="handleSignupPasswordInput"
                          />
                          <button
                            type="button"
                            class="absolute right-4 top-1/2 -translate-y-1/2 flex items-center justify-center"
                            @click="togglePassword('signup')"
                          >
                            <EyeIcon v-if="showPassword.signup" class="w-5 h-5 text-text-2" />
                            <EyeOffIcon v-else class="w-5 h-5 text-text-2" />
                          </button>
                        </div>
                      </div>

                      <!-- 确认密码 -->
                      <!-- <div class="text-sm font-[700] text-text-1 mb-2">
                        {{ t('common.confirm_password') }}
                      </div> -->
                      <div class="mb-3">
                        <div class="relative">
                          <PasswordIcon class="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5" />
                          <!-- 请输入确认密码 -->
                          <input
                            :value="formData.signup.confirmPassword"
                            :type="showConfirmPassword ? 'text' : 'password'"
                            :placeholder="t('common.enter_confirm_password')"
                            class="auth-input-placeholder w-full h-[42px] pl-[44px] pr-11 bg-input-3 border border-input-2 rounded-lg text-text-1 text-sm font-[700] focus:outline-none focus:border-theme-primary placeholder:text-text-3 placeholder:text-sm placeholder:font-[400]"
                            :class="showConfirmPassword ? '' : 'auth-password-mask'"
                            @input="handleSignupConfirmPasswordInput"
                          />
                          <button
                            type="button"
                            class="absolute right-4 top-1/2 -translate-y-1/2 flex items-center justify-center"
                            @click="toggleConfirmPassword"
                          >
                            <EyeIcon v-if="showConfirmPassword" class="w-5 h-5 text-text-2" />
                            <EyeOffIcon v-else class="w-5 h-5 text-text-2" />
                          </button>
                        </div>
                      </div>
                    </template>

                    <div v-if="showSignupInvitationCode" class="mb-3">
                      <!-- <div class="text-sm font-[700] text-text-1 mb-2">
                        {{ t('common.invitation_code') }}
                      </div> -->
                      <div class="relative">
                        <InviteIcon class="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5" />
                        <input
                          :value="formData.signup.invitationCode"
                          type="text"
                          inputmode="numeric"
                          :placeholder="t('common.enter_invitation_code')"
                          class="auth-input-placeholder w-full h-[42px] pl-[44px] pr-[3px] bg-input-3 border border-input-2 rounded-lg text-text-1 text-sm font-[700] focus:outline-none focus:border-theme-primary placeholder:text-text-3 placeholder:text-sm placeholder:font-[400]"
                          @input="handleSignupInvitationCodeInput"
                        />
                      </div>
                    </div>

                    <!-- 注册协议 -->
                    <div
                      class="mb-[30px] flex cursor-pointer items-start gap-2"
                      @click="handleCheckboxClick('agreementAccepted')"
                    >
                      <div
                        class="mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border transition-all duration-200"
                        :class="
                          formData.signup.agreementAccepted
                            ? 'bg-theme-primary border-theme-primary'
                            : 'bg-transparent border-text-3'
                        "
                      >
                        <CheckIcon
                          v-if="formData.signup.agreementAccepted"
                          class="h-3.5 w-3.5 text-icon-3"
                          :class="
                            checkboxAnimating.agreementAccepted ? 'animate-bounce-forward' : ''
                          "
                        />
                      </div>
                      <p class="min-w-0 flex-1 text-xs font-[400] leading-5 text-text-2">
                        {{ t('loginRegister.agreementPrefix') }}
                        <button
                          type="button"
                          class="text-theme-primary"
                          @click.stop="openPolicySheet"
                        >
                          {{ t('loginRegister.userAgreement') }}
                        </button>
                        {{ t('loginRegister.agreementMiddle') }}
                        <button
                          type="button"
                          class="text-theme-primary"
                          @click.stop="openPolicySheet"
                        >
                          {{ t('loginRegister.privacyPolicy') }}
                        </button>
                        .
                      </p>
                    </div>

                    <!-- 注册按钮 -->
                    <button
                      class="btn-primary w-full h-[40px] rounded-lg text-sm font-[700] text-text-4 transition-all"
                      :class="{ 'opacity-60 cursor-not-allowed': !isSignupValid }"
                      :disabled="!isSignupValid"
                      @click="handleRegister"
                    >
                      <!-- 注册 -->
                      {{ t('home.sign_Up') }}
                    </button>

                    <div class="text-center text-sm font-[700] text-text-2 mt-[20px]">
                      {{ t('common.have_account') }}
                      <button
                        type="button"
                        class="text-theme-primary"
                        @click="handleAuthTabSwitch('signin')"
                      >
                        {{ t('common.log_in_now') }}
                      </button>
                    </div>

                    <!-- 以访客身份 -->
                    <div
                      class="text-center text-sm font-[700] text-theme-primary mt-[20px] cursor-pointer"
                      @click="handleGuestContinue"
                    >
                      {{ t('common.continue') }}
                    </div>
                  </template>

                  <!-- 第三方登录 -->
                  <!-- <div class="mt-6">
                <SocialLogin :show-key-login="true" />
              </div> -->
                </div>
                <!-- 手机区号弹窗 -->
                <PhoneAreaCodePopup
                  v-model="isSigninAreaCodeDropdownOpen"
                  variant="mobile"
                  :selected-code="signinAreaCode"
                  @select="areaCode => handleSigninAreaCodeSelect(areaCode, setSigninAreaCode)"
                />
                <PhoneAreaCodePopup
                  v-model="isSignupAreaCodeDropdownOpen"
                  variant="mobile"
                  :selected-code="signupAreaCode"
                  @select="areaCode => handleSignupAreaCodeSelect(areaCode, setSignupAreaCode)"
                />
              </div>
            </transition>
          </div>
        </transition>
      </teleport>
    </template>
  </LoginRegisterFormCore>
  <LoginPolicySheet v-model:visible="showPolicySheet" />
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUpdated, ref, watch } from 'vue'
import { usePageScrollLock } from '@/composables/usePageScrollLock'
import EyeIcon from '@/static/svg/login/eye.svg?component'
import EyeOffIcon from '@/static/svg/login/eye-off.svg?component'
import SafeIcon from '@/static/svg/login/safe.svg?skipsvgo'
import PasswordIcon from '@/static/svg/login/password.svg?skipsvgo'
import CheckIcon from '@/static/svg/login/check.svg?skipsvgo'
import KeyIcon from '@/static/svg/login/key.svg?skipsvgo'
import InviteIcon from '@/static/svg/login/yaoqing.svg?skipsvgo'
import XiaIcon from '@/static/svg/login/xia.svg?skipsvgo'
import MainLogoIcon from '@/static/svg/main-logo.svg?component'
import { getPhoneAreaCodeOption } from '@/utils/phone-input'
import LoginRegisterFormCore from './LoginRegisterFormCore.vue'
import LoginPolicySheet from './LoginPolicySheet.vue'
import PhoneAreaCodePopup from './PhoneAreaCodePopup.vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import BrowseArrowIcon from '@/static/svg/login/browse-direction.svg?component'
import LottiePlayer from '@/components/LottiePlayer.vue'
import { stripLocalePrefix } from '@/utils/locale'
import { navigateTo } from '@/utils/router'
import type { LoginSetResult } from '@/api/interface/login_register'

const { t, locale } = useI18n()
const route = useRoute()
interface Props {
  visible: boolean
  defaultTab?: 'signin' | 'signup'
  loginSetting?: LoginSetResult | null
  logoUrl?: string
  backgroundImageUrl?: string
  backgroundLoading?: boolean
  overlayZIndex?: number
  documentScroll?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  defaultTab: 'signin',
  loginSetting: null,
  overlayZIndex: 10000
})

const emit = defineEmits<{
  'update:visible': [value: boolean]
  'open-reset-password': []
  'switch-tab': [tab: 'signin' | 'signup']
}>()

const showDrawer = ref(false)
const loginFormRef = ref<InstanceType<typeof LoginRegisterFormCore> | null>(null)
const methodTabsRef = ref<HTMLElement | null>(null)
const methodIndicatorRef = ref<HTMLElement | null>(null)
const isH5BackgroundLoaded = ref(false)
const isSigninAreaCodeDropdownOpen = ref(false)
const isSignupAreaCodeDropdownOpen = ref(false)
const signinAreaCodeAnchorRef = ref<HTMLElement | null>(null)
const signupAreaCodeAnchorRef = ref<HTMLElement | null>(null)
const showPolicySheet = ref(false)

const updateMethodIndicatorPosition = () => {
  const tabs = methodTabsRef.value
  const indicator = methodIndicatorRef.value
  const activeButton = tabs?.querySelector<HTMLElement>('.tab-button-new.is-active')
  if (!tabs || !indicator || !activeButton) return

  const centerOffset =
    activeButton.offsetLeft + activeButton.offsetWidth / 2 - indicator.offsetWidth / 2
  indicator.style.transform = `translateX(${centerOffset}px)`
}

onMounted(updateMethodIndicatorPosition)
onUpdated(updateMethodIndicatorPosition)
watch(locale, () => nextTick(updateMethodIndicatorPosition))

// 区号和协议层仍锁住认证页，关闭后由公共锁恢复当前表单位置。
usePageScrollLock(
  () =>
    props.visible &&
    (isSigninAreaCodeDropdownOpen.value ||
      isSignupAreaCodeDropdownOpen.value ||
      showPolicySheet.value)
)

const freezeLeavingDrawer = (element: Element) => {
  if (!props.documentScroll || !(element instanceof HTMLElement)) return
  Object.assign(element.style, { position: 'fixed', top: `${-window.scrollY}px`, width: '100%' })
}

const prepareDrawerEnter = (element: Element) => {
  if (!(element instanceof HTMLElement)) return
  for (const property of ['position', 'top', 'width']) element.style.removeProperty(property)
}

// 登录/注册弹窗背景图
const h5BackgroundImage = computed(() => {
  return props.backgroundImageUrl
})

watch(
  () => h5BackgroundImage.value,
  () => {
    isH5BackgroundLoaded.value = false
  },
  { immediate: true }
)

watch(
  () => props.visible,
  async (newVal, _, onCleanup) => {
    let cancelled = false
    let drawerTimer: ReturnType<typeof setTimeout> | undefined
    onCleanup(() => {
      cancelled = true
      clearTimeout(drawerTimer)
    })
    if (newVal) {
      isH5BackgroundLoaded.value = false
      loginFormRef.value?.resetForm()
      await nextTick()
      if (cancelled) return
      drawerTimer = setTimeout(() => {
        if (props.visible) showDrawer.value = true
      }, 50)
    } else {
      showDrawer.value = false
    }
  },
  { immediate: true }
)

const handleH5BackgroundError = () => {
  isH5BackgroundLoaded.value = true
}

/**
 * 获取当前选中的手机号区号配置。
 */
const getSelectedPhoneAreaCode = (areaCode?: string) => {
  return getPhoneAreaCodeOption(areaCode)
}

/**
 * 展开或收起登录手机号区号底部弹窗。
 */
const toggleSigninAreaCodeDropdown = () => {
  isSigninAreaCodeDropdownOpen.value = !isSigninAreaCodeDropdownOpen.value
  isSignupAreaCodeDropdownOpen.value = false
}

/**
 * 关闭登录手机号区号底部弹窗。
 */
const closeSigninAreaCodeDropdown = () => {
  isSigninAreaCodeDropdownOpen.value = false
}

/**
 * 展开或收起注册手机号区号底部弹窗。
 */
const toggleSignupAreaCodeDropdown = () => {
  isSignupAreaCodeDropdownOpen.value = !isSignupAreaCodeDropdownOpen.value
  isSigninAreaCodeDropdownOpen.value = false
}

/**
 * 关闭注册手机号区号底部弹窗。
 */
const closeSignupAreaCodeDropdown = () => {
  isSignupAreaCodeDropdownOpen.value = false
}

/**
 * 关闭所有手机号区号底部弹窗。
 */
const closeAllAreaCodeSheets = () => {
  closeSigninAreaCodeDropdown()
  closeSignupAreaCodeDropdown()
}

/**
 * 选择登录手机号区号，并收起底部弹窗。
 */
const handleSigninAreaCodeSelect = (
  areaCode: string,
  setSigninAreaCode: (areaCode: string) => void
) => {
  setSigninAreaCode(areaCode)
  closeSigninAreaCodeDropdown()
}

/**
 * 选择注册手机号区号，并收起底部弹窗。
 */
const handleSignupAreaCodeSelect = (
  areaCode: string,
  setSignupAreaCode: (areaCode: string) => void
) => {
  setSignupAreaCode(areaCode)
  closeSignupAreaCodeDropdown()
}

/**
 * 切换登录方式，并收起手机号区号底部弹窗。
 */
const handleSigninMethodClick = (
  method: string,
  setActiveLoginMethod: (method: string) => void
) => {
  setActiveLoginMethod(method)
  closeSigninAreaCodeDropdown()
  nextTick(updateMethodIndicatorPosition)
}

/**
 * 切换注册方式，并收起手机号区号底部弹窗。
 */
const handleSignupMethodClick = (
  method: string,
  setActiveSignupMethod: (method: string) => void
) => {
  setActiveSignupMethod(method)
  closeSignupAreaCodeDropdown()
  nextTick(updateMethodIndicatorPosition)
}

/**
 * H5 登录/注册互相切换时交给外层切换独立抽屉，保持和忘记密码一致的动画。
 */
const handleAuthTabSwitch = (tab: 'signin' | 'signup') => {
  closeAllAreaCodeSheets()
  emit('switch-tab', tab)
}

/**
 * 关闭 H5 登录/注册页并重置表单状态。
 */
const handleClose = (returnHomeFromMenu = false) => {
  showDrawer.value = false
  closeAllAreaCodeSheets()
  setTimeout(() => {
    loginFormRef.value?.resetForm()
    emit('update:visible', false)
    if (returnHomeFromMenu && stripLocalePrefix(route.path) === '/menu') {
      void navigateTo('/', { replace: true })
    }
  }, 350)
}

const handleDismiss = () => handleClose(true)

/**
 * 以访客身份继续时关闭当前弹窗。
 */
const handleGuestContinue = () => {
  closeAllAreaCodeSheets()
  handleDismiss()
}

/** 打开注册协议和隐私政策弹窗。 */
const openPolicySheet = () => {
  showPolicySheet.value = true
}

/**
 * 注册成功后关闭 H5 注册页。
 */
const handleRegisterSuccess = () => {
  closeAllAreaCodeSheets()
  handleClose()
}

/**
 * 登录成功后关闭 H5 登录页并刷新页面状态。
 */
const handleLoginSuccess = () => {
  closeAllAreaCodeSheets()
  handleClose()
  window.location.reload()
}
</script>

<style scoped lang="scss">
.tab-button-new {
  position: relative;

  &:active {
    transform: scale(0.98);
  }
}

@keyframes bounceForward {
  0% {
    transform: scale(0);
  }
  50% {
    transform: scale(1.3);
  }
  100% {
    transform: scale(1);
  }
}

.animate-bounce-forward {
  animation: bounceForward 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

// 遮罩层淡入淡出动画
.drawer-mask-enter-active,
.drawer-mask-leave-active {
  transition: opacity 0.3s ease;
}

.drawer-mask-enter-from,
.drawer-mask-leave-to {
  opacity: 0;
}

.drawer-mask-enter-to,
.drawer-mask-leave-from {
  opacity: 1;
}

// 抽屉滑动动画 - 从右往左滑入，从左往右滑出
.drawer-slide-enter-active,
.drawer-slide-leave-active {
  transition: transform 0.35s cubic-bezier(0.4, 0, 0.2, 1);
}

.drawer-slide-enter-from,
.drawer-slide-leave-to {
  transform: translateX(100%);
}

.drawer-slide-enter-to,
.drawer-slide-leave-from {
  transform: translateX(0);
}

.auth-mobile-overlay {
  min-height: 100dvh;
}

.auth-mobile-drawer {
  background-color: #242626 !important;
  color: #ffffff;
  padding-top: var(--app-shell-auth-top-safe-offset);
  touch-action: pan-y;
}

.auth-mobile-hero-top-mask {
  background: linear-gradient(180deg, #242626 0%, rgba(36, 38, 38, 0) 100%);
}

.auth-mobile-hero-bottom-mask {
  background: linear-gradient(180deg, rgba(36, 38, 38, 0) 0%, #242626 100%);
}

.auth-mobile-form {
  position: relative;
  z-index: 2;
}

.auth-mobile-form .auth-mobile-field-label {
  display: none;
}

.auth-mobile-form :deep(.auth-method-tabs-mobile) {
  gap: 0;
  margin-bottom: 16px;
}

.auth-mobile-form :deep(.auth-method-tabs-mobile .tab-button-new) {
  display: flex;
  min-width: 0;
  flex: 1;
  justify-content: center;
  padding-bottom: 6px;
  font-size: 16px;
  line-height: 1.2;
}

.auth-mobile-form :deep(.auth-method-indicator-mobile) {
  width: 80px;
  height: 3px;
  border-radius: 999px;
}

.auth-mobile-form :deep(input.auth-input-placeholder) {
  box-sizing: border-box;
  height: 48px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  background: #1d1e1e;
  padding-top: 0;
  padding-bottom: 0;
  font-size: 14px;
  font-weight: 500;
}

.auth-mobile-form :deep(input.auth-input-placeholder::placeholder) {
  color: #7b7d7d;
  font-size: 14px;
  font-weight: 400;
  opacity: 1;
}

.auth-mobile-form :deep(input.auth-input-placeholder.pl-\[44px\]) {
  padding-left: 42px;
}

.auth-mobile-form :deep(label > div) {
  width: 17px;
  height: 17px;
  border-radius: 5px;
}

.auth-mobile-form :deep(.btn-primary) {
  height: 48px;
  border-radius: 8px;
  background-image: linear-gradient(90deg, rgba(36, 238, 137, 0.6), rgba(159, 232, 113, 0.6));
  box-shadow:
    0 0 36px rgba(35, 238, 136, 0.3),
    inset 0 -2px rgba(29, 202, 106, 0.6);
  font-size: 16px;
}

.auth-mobile-form :deep(.auth-password-mask:not(:placeholder-shown)) {
  font-size: 20px;
}

@media (max-width: 380px) {
  .auth-mobile-form :deep(.auth-method-tabs-mobile .tab-button-new) {
    font-size: 15px;
  }
}
</style>
