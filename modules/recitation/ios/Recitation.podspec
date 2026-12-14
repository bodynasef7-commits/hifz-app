require 'json'

Pod::Spec.new do |s|
  s.name           = 'Recitation'
  s.version        = '1.0.0'
  s.summary        = 'Bridge to the Quran Lab TajweedFormer SDK'
  s.description    = 'Recitation audio in, heard units out, through the Quran Lab TajweedFormer SDK.'
  s.license        = 'UNLICENSED'
  s.author         = 'hifz-app'
  s.homepage       = 'https://github.com/bodynasef7-commits/hifz-app'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  # The SDK ships as a Swift package (with a binary Core framework), not as a pod.
  spm_dependency(s,
    url: 'https://github.com/Quran-Lab/tajweedformer-apple',
    requirement: { kind: 'upToNextMinorVersion', minimumVersion: '4.1.1' },
    products: ['TajweedFormer']
  )

  s.source_files = '**/*.{h,m,swift}'
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
