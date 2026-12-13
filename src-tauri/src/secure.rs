//! Android Keystore config protection.
//!
//! Kotlin's `KeystoreHelper` owns an AES-256-GCM key in the AndroidKeyStore.
//! Rust asks it to seal/open the sync config and never receives the key.

use jni::objects::{GlobalRef, JClass, JValue};
use jni::{JNIEnv, JavaVM};

use kurobar_client::config::ConfigProtector;

pub struct AndroidKeystore {
    vm: JavaVM,
    helper: GlobalRef,
}

impl AndroidKeystore {
    fn call(&self, method: &str, input: &[u8]) -> Result<Vec<u8>, String> {
        let mut env = self
            .vm
            .attach_current_thread()
            .map_err(|error| format!("attach JNI thread: {error}"))?;
        let input = env
            .byte_array_from_slice(input)
            .map_err(|error| format!("allocate JNI byte array: {error}"))?;
        let class = JClass::from(
            env.new_local_ref(self.helper.as_obj())
                .map_err(|error| format!("reference keystore helper: {error}"))?,
        );
        let output = env
            .call_static_method(&class, method, "([B)[B", &[JValue::Object(&input)])
            .map_err(|error| format!("{method} sync config: {error}"))?;
        let output = output
            .l()
            .map_err(|error| format!("{method} returned no bytes: {error}"))?;
        env.convert_byte_array(jni::objects::JByteArray::from(output))
            .map_err(|error| format!("read {method} output: {error}"))
    }
}

impl ConfigProtector for AndroidKeystore {
    fn label(&self) -> &'static str {
        "android-keystore"
    }

    fn seal(&self, plaintext: &[u8]) -> Result<Vec<u8>, String> {
        self.call("encrypt", plaintext)
    }

    fn open(&self, sealed: &[u8]) -> Result<Vec<u8>, String> {
        self.call("decrypt", sealed)
    }
}

/// Installs the Keystore protector from a JNI frame owned by an app class
/// (`SyncNative`), so `find_class` uses the app class loader.
pub fn install_from_env(env: &mut JNIEnv) -> Result<(), String> {
    if kurobar_client::config::protection_label().is_some() {
        return Ok(());
    }
    let class = env
        .find_class("app/kurobar/mobile/KeystoreHelper")
        .map_err(|error| format!("find KeystoreHelper: {error}"))?;
    let helper = env
        .new_global_ref(class)
        .map_err(|error| format!("reference KeystoreHelper: {error}"))?;
    let vm = env
        .get_java_vm()
        .map_err(|error| format!("get JavaVM: {error}"))?;
    kurobar_client::config::install_protector(Box::new(AndroidKeystore { vm, helper }));
    Ok(())
}
